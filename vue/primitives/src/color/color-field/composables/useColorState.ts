import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type { HSVA } from '../../../internal/color';
import type { ColorChangeReason, ColorFieldContext } from './context';
import { useControllable } from '@robonen/vue';
import { computed, isReadonly as isReadonlyRef, isRef, shallowRef, toValue, watch } from 'vue';
import { clampChannel } from '../../../internal/color';
import { injectColorFieldContext } from './context';

export const DEFAULT_HSVA: Readonly<HSVA> = Object.freeze({ h: 0, s: 1, v: 1, a: 1 });

export function sameHsva(a: HSVA, b: HSVA): boolean {
  return a.h === b.h && a.s === b.s && a.v === b.v && a.a === b.a;
}

export function cloneHsva(c: Readonly<HSVA>): HSVA {
  return { h: c.h, s: c.s, v: c.v, a: c.a };
}

export interface HsvaSetters {
  setHsva: (next: HSVA, details?: ChangeInit<ColorChangeReason>) => boolean;
  setHue: (hue: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  setSaturation: (saturation: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  setValue: (value: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  setAlpha: (alpha: number, details?: ChangeInit<ColorChangeReason>) => boolean;
  setSaturationValue: (saturation: number, value: number, details?: ChangeInit<ColorChangeReason>) => boolean;
}

/**
 * Core preserve-hue channel setters over a `get`/`write` HSVA pair.
 * Remembers the last meaningful hue when saturation or value drops to `0` so
 * dragging into a grey/black corner and back out never collapses the hue to `0`.
 */
export function createHsvaSetters(
  hsva: Ref<HSVA>,
  write: (next: HSVA, details?: ChangeInit<ColorChangeReason>) => boolean,
): HsvaSetters {
  let lastHue = hsva.value.h;

  watch(
    () => hsva.value,
    (c) => {
      if (c.s > 0 && c.v > 0)
        lastHue = c.h;
    },
  );

  function setHsva(next: HSVA, details?: ChangeInit<ColorChangeReason>): boolean {
    const h = clampChannel(next.h, 360);
    const s = clampChannel(next.s, 1);
    const v = clampChannel(next.v, 1);
    const a = clampChannel(next.a, 1);
    const resolvedHue = s > 0 && v > 0 ? h : (next.h !== 0 ? h : lastHue);
    if (s > 0 && v > 0)
      lastHue = h;
    return write({ h: resolvedHue, s, v, a }, details);
  }

  function setHue(hue: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const h = clampChannel(hue, 360);
    lastHue = h;
    const cur = hsva.value;
    return write({ h, s: cur.s, v: cur.v, a: cur.a }, details);
  }

  function setSaturation(saturation: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const s = clampChannel(saturation, 1);
    const cur = hsva.value;
    const h = s > 0 && cur.v > 0 ? cur.h : lastHue;
    return write({ h, s, v: cur.v, a: cur.a }, details);
  }

  function setValue(value: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const v = clampChannel(value, 1);
    const cur = hsva.value;
    const h = cur.s > 0 && v > 0 ? cur.h : lastHue;
    return write({ h, s: cur.s, v, a: cur.a }, details);
  }

  function setAlpha(alpha: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const cur = hsva.value;
    return write({ h: cur.h, s: cur.s, v: cur.v, a: clampChannel(alpha, 1) }, details);
  }

  function setSaturationValue(saturation: number, value: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const s = clampChannel(saturation, 1);
    const v = clampChannel(value, 1);
    const cur = hsva.value;
    const h = s > 0 && v > 0 ? cur.h : lastHue;
    return write({ h, s, v, a: cur.a }, details);
  }

  return { setHsva, setHue, setSaturation, setValue, setAlpha, setSaturationValue };
}

/**
 * Convenience preserve-hue setters mutating a standalone `Ref<HSVA>` directly.
 */
export function useHsvaSetters(hsva: Ref<HSVA>): HsvaSetters {
  return createHsvaSetters(hsva, (next) => {
    if (sameHsva(hsva.value, next))
      return false;
    hsva.value = next;
    return true;
  });
}

export interface UseColorChannelModelOptions {
  /** Explicit parent field context (`null` forces standalone mode). */
  field?: ColorFieldContext | null;
  /** Controlled standalone HSVA model (`undefined` or `null` leaves uncontrolled). */
  modelValue?: MaybeRefOrGetter<HSVA | null | undefined>;
  /** Initial standalone HSVA value (and `form.reset()` target). @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  onBeforeChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onCommit?: (value: HSVA) => void;
}

export interface UseColorChannelModelReturn extends HsvaSetters {
  field: ColorFieldContext | null;
  hsva: Ref<HSVA>;
  disabled: ComputedRef<boolean>;
  readonly: ComputedRef<boolean>;
  labelId: Ref<string | undefined>;
  commit: () => void;
  reset: () => boolean;
}

/**
 * Unified color state driver for `useHueSlider`, `useAlphaSlider`, and
 * `useColorArea`: delegates to an ancestor `ColorFieldContext` when nested
 * inside `ColorFieldRoot`, or manages a standalone `useControllable<HSVA>`
 * with preserve-hue setters when used independently.
 */
export function useColorChannelModel(options: UseColorChannelModelOptions = {}): UseColorChannelModelReturn {
  const field = options.field === undefined ? injectColorFieldContext(null) : options.field;
  const initial = cloneHsva(options.defaultValue ?? DEFAULT_HSVA);

  if (field) {
    const disabled = computed(() => field.disabled.value || toValue(options.disabled) === true);
    const isReadonly = computed(() => field.readonly.value || toValue(options.readonly) === true);
    const canWrite = () => !disabled.value && !isReadonly.value;

    return {
      field,
      hsva: field.hsva,
      disabled,
      readonly: isReadonly,
      labelId: field.labelId,
      setHsva: (next, details) => (canWrite() ? field.setHsva(next, details) : false),
      setHue: (h, details) => (canWrite() ? field.setHue(h, details) : false),
      setSaturation: (s, details) => (canWrite() ? field.setSaturation(s, details) : false),
      setValue: (v, details) => (canWrite() ? field.setValue(v, details) : false),
      setAlpha: (a, details) => (canWrite() ? field.setAlpha(a, details) : false),
      setSaturationValue: (s, v, details) => (canWrite() ? field.setSaturationValue(s, v, details) : false),
      commit: () => {
        field.commit();
        options.onCommit?.(cloneHsva(field.hsva.value));
      },
      reset: () => field.reset(),
    };
  }

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<HSVA | null | undefined>)
    : undefined;

  const model = useControllable<HSVA, ColorChangeReason>({
    value: () => toValue(source) ?? undefined,
    defaultValue: initial,
    equals: sameHsva,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const disabled = computed(() => toValue(options.disabled) === true);
  const isReadonly = computed(() => toValue(options.readonly) === true);
  const labelId = shallowRef<string | undefined>(undefined);

  const setters = createHsvaSetters(model.value, (next, details) => {
    if (disabled.value || isReadonly.value)
      return false;
    return model.set(next, details);
  });

  return {
    field: null,
    hsva: model.value,
    disabled,
    readonly: isReadonly,
    labelId,
    ...setters,
    commit: () => {
      options.onCommit?.(cloneHsva(model.value.value));
    },
    reset: () => model.set(cloneHsva(initial), { reason: 'reset', source: 'user' }),
  };
}

/**
 * Legacy helper compatible with external callers passing a standalone `Ref<HSVA>`.
 */
export function useColorState(
  standalone: Ref<HSVA>,
  disabledLocal: () => boolean,
): {
  hsva: Ref<HSVA>;
  disabled: Ref<boolean>;
  labelId: Ref<string | undefined>;
  setHue: (hue: number) => void;
  setSaturation: (saturation: number) => void;
  setValue: (value: number) => void;
  setAlpha: (alpha: number) => void;
  setSaturationValue: (saturation: number, value: number) => void;
} {
  const field = injectColorFieldContext(null);
  if (field) {
    return {
      hsva: field.hsva,
      disabled: computed(() => field.disabled.value || disabledLocal()),
      labelId: field.labelId,
      setHue: h => field.setHue(h),
      setSaturation: s => field.setSaturation(s),
      setValue: v => field.setValue(v),
      setAlpha: a => field.setAlpha(a),
      setSaturationValue: (s, v) => field.setSaturationValue(s, v),
    };
  }

  const setters = useHsvaSetters(standalone);
  return {
    hsva: standalone,
    disabled: computed(disabledLocal),
    labelId: shallowRef<string | undefined>(undefined),
    setHue: h => setters.setHue(h),
    setSaturation: s => setters.setSaturation(s),
    setValue: v => setters.setValue(v),
    setAlpha: a => setters.setAlpha(a),
    setSaturationValue: (s, v) => setters.setSaturationValue(s, v),
  };
}

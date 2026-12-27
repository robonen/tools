import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { HSVA } from '../../../internal/color';
import type { ColorChangeReason, ColorFieldContext } from '../../color-field/composables/context';
import { clamp, decimalPlaces } from '@robonen/stdlib';
import { useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { clampChannel, formatHsva, hsvToRgb } from '../../../internal/color';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useColorChannelModel } from '../../color-field/composables/useColorState';

export type ColorAreaDirection = 'ltr' | 'rtl';

export type ColorAreaAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'pageUp' | 'pageDown' | 'minSaturation' | 'maxSaturation';

const DEFAULT_AREA_KEYMAP: Record<string, ColorAreaAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  'Shift+ArrowLeft': 'leftLarge',
  'Shift+ArrowRight': 'rightLarge',
  'Shift+ArrowUp': 'upLarge',
  'Shift+ArrowDown': 'downLarge',
  PageUp: 'pageUp',
  PageDown: 'pageDown',
  Home: 'minSaturation',
  End: 'maxSaturation',
};

export interface UseColorAreaOptions {
  /** Explicit `ColorField` context (`null` forces standalone mode). */
  field?: ColorFieldContext | null;
  /** Controlled standalone HSVA model (`undefined` leaves uncontrolled). */
  modelValue?: MaybeRefOrGetter<HSVA | null | undefined>;
  /** Initial standalone HSVA value (and `form.reset()` target). @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  /** Keyboard step for saturation and brightness nudges (`0..1`). @default 0.01 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large keyboard step for Shift+Arrow and PageUp/PageDown (`0..1`). @default 0.1 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<ColorAreaDirection | undefined>;
  /** Disable interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Read-only mode (focusable thumb, mutations blocked). @default false */
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** Hidden `<input>` field name for native `<form>` submission (`#rrggbbaa`). */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Target `<form>` id attribute. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Custom `aria-valuetext` formatter describing both saturation and brightness. */
  valueText?: MaybeRefOrGetter<((saturation: number, value: number) => string | undefined) | undefined>;
  /** Custom keyboard mapping overriding default 2D area keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<ColorAreaAction> | undefined>;
  /** Register an agent bridge descriptor (`true` standalone, `false` inside `ColorField`). */
  agent?: boolean;
  onBeforeChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onCommit?: (value: HSVA) => void;
}

/**
 * 2D saturation (`x: 0..1`) and brightness/value (`y: 1..0`) picker surface.
 * Works standalone (`useControllable<HSVA>`) or synchronizes directly with an
 * ancestor `ColorField` cluster while preserving hue across `s = 0` / `v = 0`.
 */
export function useColorArea(options: UseColorAreaOptions = {}) {
  const element = useElement<HTMLElement>();
  let getThumbElement: (() => HTMLElement | null) | undefined;

  const colorState = useColorChannelModel({
    field: options.field,
    modelValue: options.modelValue,
    defaultValue: options.defaultValue,
    disabled: options.disabled,
    readonly: options.readonly,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
    onCommit: options.onCommit,
  });

  const step = computed(() => toValue(options.step) ?? 0.01);
  const largeStep = computed(() => toValue(options.largeStep) ?? 0.1);
  const dir = useDirection(() => toValue(options.dir));

  const saturation = computed(() => colorState.hsva.value.s);
  const value = computed(() => colorState.hsva.value.v);
  const hue = computed(() => colorState.hsva.value.h);

  const hueColor = computed(() => {
    const { r, g, b } = hsvToRgb({ h: hue.value, s: 1, v: 1 });
    return `rgb(${r}, ${g}, ${b})`;
  });

  function snapUnit(next: number, unit: number): number {
    const dec = Math.max(2, decimalPlaces(step.value), decimalPlaces(unit));
    return clamp(Number(next.toFixed(dec)), 0, 1);
  }

  function setSaturation(next: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const normalized = Math.round(clampChannel(next, 1) * 1e6) / 1e6;
    return colorState.setSaturation(normalized, details);
  }

  function setValue(next: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const normalized = Math.round(clampChannel(next, 1) * 1e6) / 1e6;
    return colorState.setValue(normalized, details);
  }

  function setSaturationValue(s: number, v: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const ns = Math.round(clampChannel(s, 1) * 1e6) / 1e6;
    const nv = Math.round(clampChannel(v, 1) * 1e6) / 1e6;
    return colorState.setSaturationValue(ns, nv, details);
  }

  const { resolve: resolveKey } = useKeymap<ColorAreaAction>(DEFAULT_AREA_KEYMAP, () => toValue(options.keymap));

  function onThumbKeydown(event: KeyboardEvent): boolean {
    if (colorState.disabled.value || colorState.readonly.value)
      return false;

    const action = resolveKey(event);
    if (!action)
      return false;

    event.preventDefault();
    const rtl = dir.value === 'rtl';
    const small = step.value;
    const big = largeStep.value;
    const details = { reason: 'keyboard', source: 'user', event } as const;
    let changed = false;

    switch (action) {
      case 'right':
        changed = setSaturation(snapUnit(saturation.value + (rtl ? -small : small), small), details);
        break;
      case 'left':
        changed = setSaturation(snapUnit(saturation.value + (rtl ? small : -small), small), details);
        break;
      case 'rightLarge':
        changed = setSaturation(snapUnit(saturation.value + (rtl ? -big : big), big), details);
        break;
      case 'leftLarge':
        changed = setSaturation(snapUnit(saturation.value + (rtl ? big : -big), big), details);
        break;
      case 'up':
        changed = setValue(snapUnit(value.value + small, small), details);
        break;
      case 'down':
        changed = setValue(snapUnit(value.value - small, small), details);
        break;
      case 'upLarge':
      case 'pageUp':
        changed = setValue(snapUnit(value.value + big, big), details);
        break;
      case 'downLarge':
      case 'pageDown':
        changed = setValue(snapUnit(value.value - big, big), details);
        break;
      case 'minSaturation':
        changed = setSaturation(0, details);
        break;
      case 'maxSaturation':
        changed = setSaturation(1, details);
        break;
    }

    if (changed)
      colorState.commit();
    return true;
  }

  let dragging = false;
  let startS = 0;
  let startV = 0;
  let gestureRect: DOMRect | undefined;

  function applyPointer(event: PointerEvent): void {
    const r = gestureRect ?? element.el.value?.getBoundingClientRect();
    if (!r || r.width === 0 || r.height === 0)
      return;
    let sx = (event.clientX - r.left) / r.width;
    if (dir.value === 'rtl')
      sx = 1 - sx;
    const vy = 1 - (event.clientY - r.top) / r.height;
    setSaturationValue(sx, vy, { reason: 'pointer', source: 'user', event });
  }

  function endDrag(event: PointerEvent): void {
    if (!dragging)
      return;
    dragging = false;
    gestureRect = undefined;
    try {
      (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
    }
    catch {
      // Synthetic event without active pointer capture.
    }
    if (saturation.value !== startS || value.value !== startV)
      colorState.commit();
  }

  const root = definePart(() => ({
    dir: dir.value,
    'aria-disabled': colorState.disabled.value || undefined,
    'data-disabled': colorState.disabled.value ? '' : undefined,
    'data-readonly': colorState.readonly.value ? '' : undefined,
    style: { '--color-area-hue': hueColor.value },
    onPointerdown: (event: PointerEvent) => {
      if (colorState.disabled.value || colorState.readonly.value || event.button !== 0)
        return;
      event.preventDefault();
      dragging = true;
      startS = saturation.value;
      startV = value.value;
      gestureRect = element.el.value?.getBoundingClientRect();
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }
      catch {
        // Synthetic event without active pointer capture.
      }
      applyPointer(event);
      getThumbElement?.()?.focus();
    },
    onPointermove: (event: PointerEvent) => {
      if (dragging)
        applyPointer(event);
    },
    onPointerup: endDrag,
    onPointercancel: endDrag,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => formatHsva(colorState.hsva.value, 'hex8'),
    disabled: () => colorState.disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      colorState.reset();
    },
  });

  function bindThumb(getter: () => HTMLElement | null): () => void {
    getThumbElement = getter;
    return () => {
      if (getThumbElement === getter)
        getThumbElement = undefined;
    };
  }

  if (options.agent ?? colorState.field === null) {
    useAgentDescriptor({
      kind: 'color-area',
      element: () => getThumbElement?.() ?? element.el.value,
      disabled: () => colorState.disabled.value || colorState.readonly.value,
      state: () => ({
        saturation: saturation.value,
        value: value.value,
        hue: hue.value,
      }),
      actions: {
        setSaturationValue: (s: number, v: number) => {
          const changed = setSaturationValue(Number(s), Number(v), { reason: 'api', source: 'agent' });
          if (changed)
            colorState.commit();
          return changed;
        },
        setSaturation: (s: number) => {
          const changed = setSaturation(Number(s), { reason: 'api', source: 'agent' });
          if (changed)
            colorState.commit();
          return changed;
        },
        setValue: (v: number) => {
          const changed = setValue(Number(v), { reason: 'api', source: 'agent' });
          if (changed)
            colorState.commit();
          return changed;
        },
      },
    });
  }

  return {
    hsva: colorState.hsva,
    saturation,
    value,
    hue,
    hueColor,
    step,
    largeStep,
    dir,
    direction: dir,
    disabled: colorState.disabled,
    readonly: colorState.readonly,
    labelId: colorState.labelId,
    element: element.el,
    trackRef: element.el,
    hasInput: formControl.hasInput,
    valueText: () => toValue(options.valueText),
    setSaturation,
    setValue,
    setSaturationValue,
    commit: colorState.commit,
    reset: colorState.reset,
    onThumbKeydown,
    bindThumb,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseColorAreaReturn = ReturnType<typeof useColorArea>;

export interface UseColorAreaThumbOptions {
  area: Pick<
    UseColorAreaReturn,
    | 'saturation' | 'value' | 'dir' | 'disabled' | 'readonly'
    | 'labelId' | 'valueText' | 'onThumbKeydown' | 'bindThumb'
  >;
  /** Custom `aria-valuetext` overriding `area.valueText`. */
  valueText?: MaybeRefOrGetter<((saturation: number, value: number) => string | undefined) | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the consumer provided an explicit `aria-valuetext` attribute. @default false */
  hasExplicitValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useColorAreaThumb(options: UseColorAreaThumbOptions) {
  const { area } = options;
  const element = useElement<HTMLElement>();
  const unbind = area.bindThumb(() => element.el.value);
  onScopeDispose(unbind);

  const positionStyle = computed(() => {
    const xFraction = area.dir.value === 'rtl' ? 1 - area.saturation.value : area.saturation.value;
    return {
      left: `${xFraction * 100}%`,
      top: `${(1 - area.value.value) * 100}%`,
    };
  });

  const thumb = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const sharedLabelId = !isLabelled ? area.labelId.value : undefined;
    const s = area.saturation.value;
    const v = area.value.value;

    let resolvedValueText: string | undefined;
    if (toValue(options.hasExplicitValueText) !== true) {
      const localFormatter = toValue(options.valueText) ?? area.valueText();
      resolvedValueText = localFormatter
        ? localFormatter(s, v)
        : `Saturation ${Math.round(s * 100)}%, Brightness ${Math.round(v * 100)}%`;
    }

    return {
      role: 'slider' as const,
      tabindex: area.disabled.value ? undefined : 0,
      'aria-label': !isLabelled && !sharedLabelId ? 'Saturation and brightness' : undefined,
      'aria-labelledby': sharedLabelId,
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': Math.round(v * 100),
      'aria-valuetext': resolvedValueText,
      'aria-disabled': area.disabled.value || undefined,
      'aria-readonly': area.readonly.value || undefined,
      'data-disabled': area.disabled.value ? '' : undefined,
      'data-readonly': area.readonly.value ? '' : undefined,
      style: positionStyle.value,
      onKeydown: (event: KeyboardEvent) => {
        area.onThumbKeydown(event);
      },
    };
  }, element.setRef);

  return {
    saturation: area.saturation,
    value: area.value,
    disabled: area.disabled,
    element: element.el,
    parts: { thumb },
  };
}

export type UseColorAreaThumbReturn = ReturnType<typeof useColorAreaThumb>;

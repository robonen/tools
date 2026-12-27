import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { HSVA } from '../../../internal/color';
import type { ColorChangeReason, ColorFieldContext } from '../../color-field/composables/context';
import { clamp, decimalPlaces } from '@robonen/stdlib';
import { useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { clampChannel, hsvToRgb } from '../../../internal/color';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useColorChannelModel } from '../../color-field/composables/useColorState';

export type HueSliderOrientation = 'horizontal' | 'vertical';
export type HueSliderDirection = 'ltr' | 'rtl';

export type HueSliderAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'increaseLarge' | 'decreaseLarge' | 'min' | 'max';

const DEFAULT_HUE_KEYMAP: Record<string, HueSliderAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  'Shift+ArrowLeft': 'leftLarge',
  'Shift+ArrowRight': 'rightLarge',
  'Shift+ArrowUp': 'upLarge',
  'Shift+ArrowDown': 'downLarge',
  PageUp: 'increaseLarge',
  PageDown: 'decreaseLarge',
  Home: 'min',
  End: 'max',
};

export interface UseHueSliderOptions {
  /** Explicit `ColorField` context (`null` forces standalone mode). */
  field?: ColorFieldContext | null;
  /** Controlled standalone HSVA model (`undefined` leaves uncontrolled). */
  modelValue?: MaybeRefOrGetter<HSVA | null | undefined>;
  /** Initial standalone HSVA value (and `form.reset()` target). @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  /** Keyboard step in degrees. @default 1 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large-step multiplier (PageUp/PageDown and Shift+Arrow). @default 10 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Rail orientation. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<HueSliderOrientation | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<HueSliderDirection | undefined>;
  /** Reverse track growth direction. @default false */
  inverted?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Read-only mode (focusable thumb, mutations blocked). @default false */
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** Hidden `<input>` field name for native `<form>` submission. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Target `<form>` id attribute. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Custom `aria-valuetext` formatter (defaults to `"<round(hue)>°"`). */
  valueText?: MaybeRefOrGetter<((hue: number) => string | undefined) | undefined>;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<HueSliderAction> | undefined>;
  /** Register an agent bridge descriptor (`true` standalone, `false` inside `ColorField`). */
  agent?: boolean;
  onBeforeChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onCommit?: (value: HSVA) => void;
}

/**
 * 1D hue slider (`0–360°`). Works standalone (`useControllable<HSVA>`) or
 * synchronizes directly with an ancestor `ColorField` cluster without RGB
 * round-tripping.
 */
export function useHueSlider(options: UseHueSliderOptions = {}) {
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

  const step = computed(() => toValue(options.step) ?? 1);
  const decimals = computed(() => decimalPlaces(step.value));
  const largeStep = computed(() => toValue(options.largeStep) ?? 10);
  const orientation = computed<HueSliderOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const inverted = computed(() => toValue(options.inverted) === true);
  const flipped = computed(() =>
    orientation.value === 'horizontal' ? (dir.value === 'rtl') !== inverted.value : !inverted.value);

  const hue = computed(() => colorState.hsva.value.h);
  const percent = computed(() => (hue.value / 360) * 100);
  const hueColor = computed(() => {
    const { r, g, b } = hsvToRgb({ h: hue.value, s: 1, v: 1 });
    return `rgb(${r}, ${g}, ${b})`;
  });

  function setHue(next: number, details?: ChangeInit<ColorChangeReason>): boolean {
    return colorState.setHue(clampChannel(next, 360), details);
  }

  function stepBy(units: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const raw = hue.value + units * step.value;
    const snapped = clamp(Number(raw.toFixed(decimals.value)), 0, 360);
    return setHue(snapped, details);
  }

  const { resolve: resolveKey } = useKeymap<HueSliderAction>(DEFAULT_HUE_KEYMAP, () => toValue(options.keymap));

  function stepsOf(action: HueSliderAction): number | 'min' | 'max' | undefined {
    if (action === 'min' || action === 'max')
      return action;
    const large = largeStep.value;
    if (action === 'increaseLarge')
      return large;
    if (action === 'decreaseLarge')
      return -large;

    const big = action.endsWith('Large');
    const axisDir = big ? action.slice(0, -5) : action;
    const unit = big ? large : 1;
    const horizontal = orientation.value === 'horizontal';

    if (axisDir === 'left' || axisDir === 'right') {
      const more = axisDir === 'right';
      return (horizontal && flipped.value ? !more : more) ? unit : -unit;
    }
    const more = axisDir === 'up';
    return (!horizontal && !flipped.value ? !more : more) ? unit : -unit;
  }

  function onThumbKeydown(event: KeyboardEvent): boolean {
    if (colorState.disabled.value || colorState.readonly.value)
      return false;

    const action = resolveKey(event);
    const steps = action && stepsOf(action);
    if (steps === undefined)
      return false;

    event.preventDefault();
    const details = { reason: 'keyboard', source: 'user', event } as const;
    const changed = steps === 'min' || steps === 'max'
      ? setHue(steps === 'min' ? 0 : 360, details)
      : stepBy(steps, details);

    if (changed)
      colorState.commit();
    return true;
  }

  let dragging = false;
  let startHue = 0;
  let gestureRect: DOMRect | undefined;

  function hueAt(event: PointerEvent): number {
    const r = gestureRect ?? element.el.value?.getBoundingClientRect();
    if (!r)
      return hue.value;
    const horizontal = orientation.value === 'horizontal';
    const size = horizontal ? r.width : r.height;
    if (size === 0)
      return hue.value;
    let offset = horizontal ? event.clientX - r.left : event.clientY - r.top;
    if (flipped.value)
      offset = size - offset;
    return clampChannel((offset / size) * 360, 360);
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
    if (hue.value !== startHue)
      colorState.commit();
  }

  const root = definePart(() => ({
    dir: dir.value,
    'aria-disabled': colorState.disabled.value || undefined,
    'data-disabled': colorState.disabled.value ? '' : undefined,
    'data-readonly': colorState.readonly.value ? '' : undefined,
    'data-orientation': orientation.value,
    style: { '--hue-slider-color': hueColor.value },
    onPointerdown: (event: PointerEvent) => {
      if (colorState.disabled.value || colorState.readonly.value || event.button !== 0)
        return;
      event.preventDefault();
      dragging = true;
      startHue = hue.value;
      gestureRect = element.el.value?.getBoundingClientRect();
      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }
      catch {
        // Synthetic event without active pointer capture.
      }
      setHue(hueAt(event), { reason: 'pointer', source: 'user', event });
      getThumbElement?.()?.focus();
    },
    onPointermove: (event: PointerEvent) => {
      if (dragging)
        setHue(hueAt(event), { reason: 'pointer', source: 'user', event });
    },
    onPointerup: endDrag,
    onPointercancel: endDrag,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toFormValue(Math.round(hue.value * 100) / 100),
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
      kind: 'hue-slider',
      element: () => getThumbElement?.() ?? element.el.value,
      disabled: () => colorState.disabled.value || colorState.readonly.value,
      state: () => ({
        value: Math.round(hue.value),
        hue: hue.value,
      }),
      actions: {
        setValue: (next: number) => {
          const changed = setHue(Number(next), { reason: 'api', source: 'agent' });
          if (changed)
            colorState.commit();
          return changed;
        },
        setHue: (next: number) => {
          const changed = setHue(Number(next), { reason: 'api', source: 'agent' });
          if (changed)
            colorState.commit();
          return changed;
        },
      },
    });
  }

  return {
    hsva: colorState.hsva,
    hue,
    percent,
    hueColor,
    step,
    largeStep,
    orientation,
    dir,
    direction: dir,
    inverted,
    flipped,
    disabled: colorState.disabled,
    readonly: colorState.readonly,
    labelId: colorState.labelId,
    element: element.el,
    trackRef: element.el,
    hasInput: formControl.hasInput,
    valueText: () => toValue(options.valueText),
    setHue,
    stepBy,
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

export type UseHueSliderReturn = ReturnType<typeof useHueSlider>;

export interface UseHueSliderThumbOptions {
  slider: Pick<
    UseHueSliderReturn,
    | 'hue' | 'percent' | 'orientation' | 'flipped' | 'disabled' | 'readonly'
    | 'labelId' | 'valueText' | 'onThumbKeydown' | 'bindThumb'
  >;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export function useHueSliderThumb(options: UseHueSliderThumbOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();
  const unbind = slider.bindThumb(() => element.el.value);
  onScopeDispose(unbind);

  const positionStyle = computed(() => {
    const pos = `${slider.percent.value}%`;
    const horizontal = slider.orientation.value === 'horizontal';
    const edge = horizontal
      ? (slider.flipped.value ? 'right' : 'left')
      : (slider.flipped.value ? 'bottom' : 'top');
    return { [edge]: pos };
  });

  const thumb = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const sharedLabelId = !isLabelled ? slider.labelId.value : undefined;
    const customText = slider.valueText();
    const rounded = Math.round(slider.hue.value);

    return {
      role: 'slider' as const,
      tabindex: slider.disabled.value ? undefined : 0,
      'aria-label': !isLabelled && !sharedLabelId ? 'Hue' : undefined,
      'aria-labelledby': sharedLabelId,
      'aria-valuemin': 0,
      'aria-valuemax': 360,
      'aria-valuenow': rounded,
      'aria-valuetext': customText ? customText(slider.hue.value) : `${rounded}°`,
      'aria-orientation': slider.orientation.value,
      'aria-disabled': slider.disabled.value || undefined,
      'aria-readonly': slider.readonly.value || undefined,
      'data-disabled': slider.disabled.value ? '' : undefined,
      'data-readonly': slider.readonly.value ? '' : undefined,
      'data-orientation': slider.orientation.value,
      style: positionStyle.value,
      onKeydown: (event: KeyboardEvent) => {
        slider.onThumbKeydown(event);
      },
    };
  }, element.setRef);

  return {
    hue: slider.hue,
    percent: slider.percent,
    disabled: slider.disabled,
    element: element.el,
    parts: { thumb },
  };
}

export type UseHueSliderThumbReturn = ReturnType<typeof useHueSliderThumb>;

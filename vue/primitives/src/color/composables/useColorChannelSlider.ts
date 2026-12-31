import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import type { HSVA } from '../../internal/color';
import type { ColorChangeReason, ColorFieldContext } from '../color-field/composables/context';
import { capturePointer, releasePointer } from '@robonen/platform/browsers';
import { clamp, decimalPlaces } from '@robonen/stdlib';
import { useKeymap, useRafCoalesce } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../core/parts';
import { useDirection } from '../../utilities/config-provider/useDirection';
import { useColorChannelModel } from '../color-field/composables/useColorState';

export type ColorChannelSliderOrientation = 'horizontal' | 'vertical';
export type ColorChannelSliderDirection = 'ltr' | 'rtl';

export type ColorChannelSliderAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'increaseLarge' | 'decreaseLarge' | 'min' | 'max';

const DEFAULT_CHANNEL_KEYMAP: Record<string, ColorChannelSliderAction> = {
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

export interface UseColorChannelSliderOptions {
  /** Explicit `ColorField` context (`null` forces standalone mode). */
  field?: ColorFieldContext | null;
  /** Controlled standalone HSVA model (`undefined` leaves uncontrolled). */
  modelValue?: MaybeRefOrGetter<HSVA | null | undefined>;
  /** Initial standalone HSVA value (and `form.reset()` target). @default { h: 0, s: 1, v: 1, a: 1 } */
  defaultValue?: HSVA;
  /** Keyboard step in channel units. */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large-step multiplier (PageUp/PageDown and Shift+Arrow). @default 10 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Rail orientation. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<ColorChannelSliderOrientation | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<ColorChannelSliderDirection | undefined>;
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
  /** Custom `aria-valuetext` formatter. */
  valueText?: MaybeRefOrGetter<((value: number) => string | undefined) | undefined>;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<ColorChannelSliderAction> | undefined>;
  /** Register an agent bridge descriptor (`true` standalone, `false` inside `ColorField`). */
  agent?: boolean;
  onBeforeChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onChange?: (value: HSVA, details: ChangeDetails<ColorChangeReason>) => void;
  onCommit?: (value: HSVA) => void;
}

export interface ColorChannelSliderSpec {
  max: number;
  defaultStep: number;
  minDecimals?: number;
  cssVar: string;
  readValue: (hsva: HSVA) => number;
  writeValue: (
    colorState: ReturnType<typeof useColorChannelModel>,
    next: number,
    details?: ChangeInit<ColorChangeReason>,
  ) => boolean;
  formatColorCss: (hsva: HSVA) => string;
  formatFormValue: (value: number) => number;
  agentKind: string;
  agentState: (value: number) => Record<string, unknown>;
  agentExtraActionName: string;
}

/**
 * Shared 1D color channel slider engine backing both `useHueSlider` and
 * `useAlphaSlider` (pointer capture, RTL/inverted/orientation axis math,
 * keymap stepping, form control, and agent descriptor).
 */
export function useColorChannelSlider(
  options: UseColorChannelSliderOptions,
  spec: ColorChannelSliderSpec,
) {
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

  const step = computed(() => toValue(options.step) ?? spec.defaultStep);
  const decimals = computed(() => Math.max(spec.minDecimals ?? 0, decimalPlaces(step.value)));
  const largeStep = computed(() => toValue(options.largeStep) ?? 10);
  const orientation = computed<ColorChannelSliderOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const inverted = computed(() => toValue(options.inverted) === true);
  const flipped = computed(() =>
    orientation.value === 'horizontal' ? (dir.value === 'rtl') !== inverted.value : !inverted.value);

  const value = computed(() => spec.readValue(colorState.hsva.value));
  const percent = computed(() => (value.value / spec.max) * 100);
  const colorCss = computed(() => spec.formatColorCss(colorState.hsva.value));

  function setValue(next: number, details?: ChangeInit<ColorChangeReason>): boolean {
    return spec.writeValue(colorState, next, details);
  }

  function stepBy(units: number, details?: ChangeInit<ColorChangeReason>): boolean {
    const raw = value.value + units * step.value;
    const snapped = clamp(Number(raw.toFixed(decimals.value)), 0, spec.max);
    return setValue(snapped, details);
  }

  const { resolve: resolveKey } = useKeymap<ColorChannelSliderAction>(
    DEFAULT_CHANNEL_KEYMAP,
    () => toValue(options.keymap),
  );

  function stepsOf(action: ColorChannelSliderAction): number | 'min' | 'max' | undefined {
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
      ? setValue(steps === 'min' ? 0 : spec.max, details)
      : stepBy(steps, details);

    if (changed)
      colorState.commit();
    return true;
  }

  let dragging = false;
  let startValue = 0;
  let gestureRect: DOMRect | undefined;

  function valueAt(event: PointerEvent): number {
    const r = gestureRect ?? element.el.value?.getBoundingClientRect();
    if (!r)
      return value.value;
    const horizontal = orientation.value === 'horizontal';
    const size = horizontal ? r.width : r.height;
    if (size === 0)
      return value.value;
    let offset = horizontal ? event.clientX - r.left : event.clientY - r.top;
    if (flipped.value)
      offset = size - offset;
    return clamp((offset / size) * spec.max, 0, spec.max);
  }

  const applyDrag = useRafCoalesce((event: PointerEvent) => {
    if (dragging)
      setValue(valueAt(event), { reason: 'pointer', source: 'user', event });
  });

  function endDrag(event: PointerEvent): void {
    if (!dragging)
      return;
    applyDrag.flush();
    dragging = false;
    gestureRect = undefined;
    releasePointer(event.currentTarget as Element | null, event.pointerId);
    if (value.value !== startValue)
      colorState.commit();
  }

  function onRootPointerdown(event: PointerEvent): void {
    if (colorState.disabled.value || colorState.readonly.value || event.button !== 0)
      return;
    event.preventDefault();
    dragging = true;
    startValue = value.value;
    gestureRect = element.el.value?.getBoundingClientRect();
    capturePointer(event.currentTarget as Element | null, event.pointerId);
    setValue(valueAt(event), { reason: 'pointer', source: 'user', event });
    getThumbElement?.()?.focus();
  }

  function onRootPointermove(event: PointerEvent): void {
    if (dragging)
      applyDrag.schedule(event);
  }

  const root = definePart(() => ({
    dir: dir.value,
    'aria-disabled': colorState.disabled.value || undefined,
    'data-disabled': colorState.disabled.value ? '' : undefined,
    'data-readonly': colorState.readonly.value ? '' : undefined,
    'data-orientation': orientation.value,
    style: { [spec.cssVar]: colorCss.value },
    onPointerdown: onRootPointerdown,
    onPointermove: onRootPointermove,
    onPointerup: endDrag,
    onPointercancel: endDrag,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toFormValue(spec.formatFormValue(value.value)),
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
    const applyAgentValue = (next: number) => {
      const changed = setValue(Number(next), { reason: 'api', source: 'agent' });
      if (changed)
        colorState.commit();
      return changed;
    };

    useAgentDescriptor({
      kind: spec.agentKind,
      element: () => getThumbElement?.() ?? element.el.value,
      disabled: () => colorState.disabled.value || colorState.readonly.value,
      state: () => spec.agentState(value.value),
      actions: {
        setValue: applyAgentValue,
        [spec.agentExtraActionName]: applyAgentValue,
      },
    });
  }

  return {
    hsva: colorState.hsva,
    value,
    percent,
    colorCss,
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
    setValue,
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

export interface ColorChannelThumbDriver {
  percent: ComputedRef<number>;
  orientation: ComputedRef<ColorChannelSliderOrientation>;
  flipped: ComputedRef<boolean>;
  disabled: ComputedRef<boolean>;
  readonly: ComputedRef<boolean>;
  labelId: ComputedRef<string | undefined>;
  valueText: () => ((value: number) => string | undefined) | undefined;
  onThumbKeydown: (event: KeyboardEvent) => boolean;
  bindThumb: (getter: () => HTMLElement | null) => () => void;
}

export interface ColorChannelThumbSpec {
  defaultLabel: string;
  max: number;
  getValue: () => number;
  toValueNow: (value: number) => number;
  defaultValueText: (value: number) => string;
}

/** Shared thumb positioning and ARIA bindings for 1D color channel sliders. */
export function useColorChannelSliderThumb(
  slider: ColorChannelThumbDriver,
  labelled: MaybeRefOrGetter<boolean | undefined>,
  spec: ColorChannelThumbSpec,
) {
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
    const isLabelled = toValue(labelled) === true;
    const sharedLabelId = !isLabelled ? slider.labelId.value : undefined;
    const customText = slider.valueText();
    const cur = spec.getValue();

    return {
      role: 'slider' as const,
      tabindex: slider.disabled.value ? undefined : 0,
      'aria-label': !isLabelled && !sharedLabelId ? spec.defaultLabel : undefined,
      'aria-labelledby': sharedLabelId,
      'aria-valuemin': 0,
      'aria-valuemax': spec.max,
      'aria-valuenow': spec.toValueNow(cur),
      'aria-valuetext': customText ? customText(cur) : spec.defaultValueText(cur),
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
    percent: slider.percent,
    disabled: slider.disabled,
    element: element.el,
    parts: { thumb },
  };
}

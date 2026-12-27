import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import { clamp } from '@robonen/stdlib';
import { useControllable, useEventListener, useKeymap } from '@robonen/vue';
import { computed, isReadonly as isReadonlyRef, isRef, onScopeDispose, readonly, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type CompareSliderOrientation = 'horizontal' | 'vertical';
export type CompareSliderDirection = 'ltr' | 'rtl';
export type CompareSliderValueText = (position: number) => string | undefined;
export type CompareSliderChangeReason = 'pointer' | 'hover' | 'keyboard' | 'api' | 'reset';

export type CompareSliderAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'pageUp' | 'pageDown' | 'min' | 'max';

const DEFAULT_COMPARE_SLIDER_KEYMAP: Record<string, CompareSliderAction> = {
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
  Home: 'min',
  End: 'max',
};

const BEFORE_STYLE = Object.freeze({
  position: 'absolute',
  top: '0',
  right: '0',
  bottom: '0',
  left: '0',
});

const ROOT_STYLE = Object.freeze({
  position: 'relative',
});

export interface UseCompareSliderOptions {
  /** Controlled reveal position (`0..100`, `v-model:position`). */
  position?: MaybeRefOrGetter<number | undefined>;
  /** Alias controlled reveal position (`0..100`, `v-model`). */
  modelValue?: MaybeRefOrGetter<number | undefined>;
  /** Uncontrolled initial reveal position (`0..100`). @default 50 */
  defaultPosition?: MaybeRefOrGetter<number | undefined>;
  /** Alias uncontrolled initial reveal position (`0..100`). */
  defaultValue?: MaybeRefOrGetter<number | undefined>;
  /** Orientation. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<CompareSliderOrientation | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Invert the direction of interaction and revealed side. @default false */
  inverted?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<CompareSliderDirection | undefined>;
  /** Position change per Arrow key press. @default 1 */
  keyboardStep?: MaybeRefOrGetter<number | undefined>;
  /** Position change per Shift+Arrow / Page key press. @default 10 */
  keyboardLargeStep?: MaybeRefOrGetter<number | undefined>;
  /** Follow pointer on hover without pressing. @default false */
  hover?: MaybeRefOrGetter<boolean | undefined>;
  /** Optional `aria-valuetext` formatter on `0..100`. */
  valueText?: MaybeRefOrGetter<CompareSliderValueText | undefined>;
  /** Hidden `<input>` name for native `<form>` submission. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Target `<form>` id attribute. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping overriding default slider keys. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<CompareSliderAction> | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeChange?: (position: number, details: ChangeDetails<CompareSliderChangeReason>) => void;
  onChange?: (position: number, details: ChangeDetails<CompareSliderChangeReason>) => void;
  onCommit?: (position: number) => void;
}

export function useCompareSlider(options: UseCompareSliderOptions = {}) {
  const element = useElement<HTMLElement>();
  let getHandleElement: (() => HTMLElement | null) | undefined;

  const seed = clamp(
    toValue(options.defaultPosition) ?? toValue(options.defaultValue) ?? 50,
    0,
    100,
  );

  const source = options.position ?? options.modelValue;
  const writable = isRef(source) && !isReadonlyRef(source)
    ? (source as Ref<number | undefined>)
    : undefined;

  const model = useControllable<number, CompareSliderChangeReason>({
    value: () => {
      const v = toValue(options.position) ?? toValue(options.modelValue);
      return typeof v === 'number' ? clamp(v, 0, 100) : undefined;
    },
    defaultValue: seed,
    onBeforeChange: options.onBeforeChange,
    onChange: (val, details) => {
      if (writable)
        writable.value = val;
      options.onChange?.(val, details);
    },
  });

  const position = computed<number>(() => model.value.value);
  const orientation = computed<CompareSliderOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const direction = useDirection(() => toValue(options.dir));
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const inverted = computed<boolean>(() => toValue(options.inverted) === true);
  const keyboardStep = computed<number>(() => toValue(options.keyboardStep) ?? 1);
  const keyboardLargeStep = computed<number>(() => toValue(options.keyboardLargeStep) ?? 10);
  const hover = computed<boolean>(() => toValue(options.hover) === true);

  const flip = computed<boolean>(() =>
    orientation.value === 'horizontal'
      ? (direction.value === 'rtl') !== inverted.value
      : inverted.value);

  function setPosition(
    next: number,
    details: ChangeInit<CompareSliderChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    return model.set(clamp(next, 0, 100), details);
  }

  function stepBy(
    delta: number,
    details: ChangeInit<CompareSliderChangeReason> = { reason: 'api', source: 'api' },
  ): boolean {
    if (disabled.value)
      return false;
    return model.set(clamp(position.value + delta, 0, 100), details);
  }

  function commit(): void {
    options.onCommit?.(position.value);
  }

  function reset(): void {
    model.set(seed, { reason: 'reset', source: 'api' });
  }

  function positionFromClient(clientX: number, clientY: number, rect?: DOMRect): number {
    const r = rect ?? element.el.value?.getBoundingClientRect();
    if (!r)
      return 0;
    const horizontal = orientation.value === 'horizontal';
    const size = horizontal ? r.width : r.height;
    if (size === 0)
      return 0;
    let offset = horizontal ? clientX - r.left : clientY - r.top;
    if (flip.value)
      offset = size - offset;
    return clamp((offset / size) * 100, 0, 100);
  }

  let gestureRect: DOMRect | undefined;

  const drag = usePointerDrag(() => element.el.value, {
    threshold: 0,
    disabled: () => disabled.value,
    preventDefault: true,
    onStart: (state, event) => {
      gestureRect = element.el.value?.getBoundingClientRect();
      setPosition(positionFromClient(state.point.x, state.point.y, gestureRect), {
        reason: 'pointer',
        source: 'user',
        event,
      });
      getHandleElement?.()?.focus({ preventScroll: true });
    },
    onMove: (state, event) => {
      setPosition(positionFromClient(state.point.x, state.point.y, gestureRect), {
        reason: 'pointer',
        source: 'user',
        event,
      });
    },
    onEnd: () => {
      gestureRect = undefined;
    },
    onCommit: () => {
      commit();
    },
  });

  const hovering = shallowRef(false);

  useEventListener(() => element.el.value, 'pointermove', (event: PointerEvent) => {
    if (disabled.value || !hover.value || drag.isDragging.value)
      return;
    setPosition(positionFromClient(event.clientX, event.clientY), {
      reason: 'hover',
      source: 'user',
      event,
    });
  });

  useEventListener(() => element.el.value, 'pointerenter', () => {
    if (disabled.value || !hover.value)
      return;
    hovering.value = true;
  });

  useEventListener(() => element.el.value, 'pointerleave', () => {
    hovering.value = false;
  });

  const { resolve: resolveKey } = useKeymap<CompareSliderAction>(
    DEFAULT_COMPARE_SLIDER_KEYMAP,
    () => toValue(options.keymap),
  );

  function onHandleKeydown(event: KeyboardEvent): boolean {
    if (disabled.value)
      return false;
    const action = resolveKey(event);
    if (!action)
      return false;

    const details = { reason: 'keyboard', source: 'user', event } as const;
    if (action === 'min') {
      event.preventDefault();
      if (setPosition(0, details))
        commit();
      return true;
    }
    if (action === 'max') {
      event.preventDefault();
      if (setPosition(100, details))
        commit();
      return true;
    }

    const horizontal = orientation.value === 'horizontal';
    const flipped = flip.value;
    const small = keyboardStep.value;
    const large = keyboardLargeStep.value;
    let delta = 0;

    switch (action) {
      case 'right':
        delta = horizontal ? (flipped ? -small : small) : 0;
        break;
      case 'rightLarge':
        delta = horizontal ? (flipped ? -large : large) : 0;
        break;
      case 'left':
        delta = horizontal ? (flipped ? small : -small) : 0;
        break;
      case 'leftLarge':
        delta = horizontal ? (flipped ? large : -large) : 0;
        break;
      case 'up':
        delta = horizontal ? 0 : (flipped ? small : -small);
        break;
      case 'upLarge':
        delta = horizontal ? 0 : (flipped ? large : -large);
        break;
      case 'down':
        delta = horizontal ? 0 : (flipped ? -small : small);
        break;
      case 'downLarge':
        delta = horizontal ? 0 : (flipped ? -large : large);
        break;
      case 'pageUp':
        delta = horizontal ? large : (flipped ? large : -large);
        break;
      case 'pageDown':
        delta = horizontal ? -large : (flipped ? -large : large);
        break;
    }

    if (delta === 0)
      return false;
    event.preventDefault();
    if (stepBy(delta, details))
      commit();
    return true;
  }

  function bindHandle(getter: () => HTMLElement | null): () => void {
    getHandleElement = getter;
    return () => {
      if (getHandleElement === getter)
        getHandleElement = undefined;
    };
  }

  const root = definePart(() => ({
    dir: direction.value,
    style: ROOT_STYLE,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': orientation.value,
    'data-dragging': drag.isDragging.value ? '' : undefined,
    'data-hovering': hovering.value ? '' : undefined,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toFormValue(Math.round(position.value * 100) / 100),
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      reset();
    },
  });

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'compare-slider',
      element: () => getHandleElement?.() ?? element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        position: Math.round(position.value * 100) / 100,
        value: Math.round(position.value * 100) / 100,
        orientation: orientation.value,
      }),
      actions: {
        setPosition: (next: number) => {
          const changed = setPosition(Number(next), { reason: 'api', source: 'agent' });
          if (changed)
            commit();
          return changed;
        },
        setValue: (next: number) => {
          const changed = setPosition(Number(next), { reason: 'api', source: 'agent' });
          if (changed)
            commit();
          return changed;
        },
      },
    });
  }

  return {
    position,
    orientation,
    direction,
    dir: direction,
    disabled,
    inverted,
    flip,
    keyboardStep,
    keyboardLargeStep,
    hover,
    isDragging: drag.isDragging,
    hovering: readonly(hovering),
    element: element.el,
    hasInput: formControl.hasInput,
    valueText: () => toValue(options.valueText),
    setPosition,
    step: stepBy,
    stepBy,
    commit,
    reset,
    onHandleKeydown,
    bindHandle,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseCompareSliderReturn = ReturnType<typeof useCompareSlider>;

export interface UseCompareSliderLayerOptions {
  slider: Pick<UseCompareSliderReturn, 'position' | 'orientation' | 'disabled' | 'flip'>;
}

export function useCompareSliderBefore(options: UseCompareSliderLayerOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();

  const before = definePart(() => ({
    style: BEFORE_STYLE,
    'data-primitives-compare-before': '',
    'data-disabled': slider.disabled.value ? '' : undefined,
    'data-orientation': slider.orientation.value,
  }), element.setRef);

  return {
    element: element.el,
    parts: { before },
  };
}

export function useCompareSliderAfter(options: UseCompareSliderLayerOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();

  const clipPath = computed<string>(() => {
    const p = clamp(slider.position.value, 0, 100);
    const hidden = 100 - p;
    const horizontal = slider.orientation.value === 'horizontal';
    const flipped = slider.flip.value;
    if (horizontal) {
      return flipped
        ? `inset(0% 0% 0% ${hidden}%)`
        : `inset(0% ${hidden}% 0% 0%)`;
    }
    return flipped
      ? `inset(${hidden}% 0% 0% 0%)`
      : `inset(0% 0% ${hidden}% 0%)`;
  });

  const style = computed(() => ({
    position: 'absolute' as const,
    top: '0',
    right: '0',
    bottom: '0',
    left: '0',
    clipPath: clipPath.value,
  }));

  const after = definePart(() => ({
    style: style.value,
    'data-primitives-compare-after': '',
    'data-disabled': slider.disabled.value ? '' : undefined,
    'data-orientation': slider.orientation.value,
  }), element.setRef);

  return {
    position: slider.position,
    clipPath,
    element: element.el,
    parts: { after },
  };
}

function buildSeamStyle(position: number, orientation: CompareSliderOrientation, flipped: boolean) {
  const pct = `${position}%`;
  if (orientation === 'horizontal') {
    return {
      position: 'absolute' as const,
      left: flipped ? undefined : pct,
      right: flipped ? pct : undefined,
      top: undefined,
      bottom: undefined,
    };
  }
  return {
    position: 'absolute' as const,
    left: undefined,
    right: undefined,
    top: flipped ? undefined : pct,
    bottom: flipped ? pct : undefined,
  };
}

export function useCompareSliderDivider(options: UseCompareSliderLayerOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();

  const style = computed(() =>
    buildSeamStyle(slider.position.value, slider.orientation.value, slider.flip.value));

  const divider = definePart(() => ({
    'aria-hidden': 'true' as const,
    style: style.value,
    'data-primitives-compare-divider': '',
    'data-disabled': slider.disabled.value ? '' : undefined,
    'data-orientation': slider.orientation.value,
  }), element.setRef);

  return {
    position: slider.position,
    element: element.el,
    parts: { divider },
  };
}

export interface UseCompareSliderHandleOptions {
  slider: Pick<
    UseCompareSliderReturn,
    | 'position' | 'orientation' | 'disabled' | 'flip'
    | 'valueText' | 'onHandleKeydown' | 'bindHandle'
  >;
  /** Per-handle `aria-valuetext` formatter overriding the root's `valueText`. */
  valueText?: MaybeRefOrGetter<CompareSliderValueText | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the consumer provided an explicit `aria-valuetext` attribute. @default false */
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCompareSliderHandle(options: UseCompareSliderHandleOptions) {
  const { slider } = options;
  const element = useElement<HTMLElement>();
  const unbind = slider.bindHandle(() => element.el.value);
  onScopeDispose(unbind);

  const style = computed(() =>
    buildSeamStyle(slider.position.value, slider.orientation.value, slider.flip.value));

  const handle = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const hasCustomValueText = toValue(options.hasValueText) === true;
    const fmt = toValue(options.valueText) ?? slider.valueText();

    return {
      role: 'slider' as const,
      tabindex: slider.disabled.value ? -1 : 0,
      'aria-label': isLabelled ? undefined : 'Comparison position',
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': slider.position.value,
      'aria-valuetext': !hasCustomValueText && fmt ? fmt(slider.position.value) : undefined,
      'aria-orientation': slider.orientation.value,
      'aria-disabled': slider.disabled.value || undefined,
      'data-primitives-compare-handle': '',
      'data-disabled': slider.disabled.value ? '' : undefined,
      'data-orientation': slider.orientation.value,
      style: style.value,
      onKeydown: (event: KeyboardEvent) => {
        slider.onHandleKeydown(event);
      },
    };
  }, element.setRef);

  return {
    position: slider.position,
    disabled: slider.disabled,
    element: element.el,
    parts: { handle },
  };
}

import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import { clamp, decimalPlaces, roundToStep } from '@robonen/stdlib';
import { useControllable, useKeymap } from '@robonen/vue';
import { computed, isReadonly, isRef, shallowReactive, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { getClosestValueIndex, hasMinStepsBetweenSortedValues, scaleLinear } from './utils';

export type SliderOrientation = 'horizontal' | 'vertical';
export type SliderDirection = 'ltr' | 'rtl';
export type SliderChangeReason = 'pointer' | 'keyboard' | 'bounds' | 'reset';

/**
 * Where a thumb sits at the ends: `'overflow'` centers it on the end, half
 * outside the track; `'contain'` keeps it inside the track.
 */
export type SliderThumbAlignment = 'overflow' | 'contain';

/** A readable text for a thumb's value (`aria-valuetext`); `undefined` leaves it out. */
export type SliderValueText = (value: number, index: number) => string | undefined;

/**
 * Keys are bound to physical directions (orientation, reading direction and
 * `inverted` turn them into more or less) plus the large steps and the ends.
 */
export type SliderAction =
  | 'left' | 'right' | 'up' | 'down'
  | 'leftLarge' | 'rightLarge' | 'upLarge' | 'downLarge'
  | 'increaseLarge' | 'decreaseLarge' | 'min' | 'max';

/** A thumb, as the slider sees it. */
export interface SliderThumbEntry {
  key: symbol;
  el: () => HTMLElement | null;
}

const DEFAULT_KEYMAP: Keymap<SliderAction> = {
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

export interface UseSliderOptions {
  /** The controlled values, one per thumb; a writable ref is written back. `undefined` leaves them uncontrolled. */
  modelValue?: MaybeRefOrGetter<number[] | null | undefined>;
  /** The initial values while uncontrolled, and the ones `form.reset()` restores. @default [min] */
  defaultValue?: number | number[];
  /** @default 0 */
  min?: MaybeRefOrGetter<number | undefined>;
  /** @default 100 */
  max?: MaybeRefOrGetter<number | undefined>;
  /** Values snap to `min + n * step`. @default 1 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Steps of `step` that keep neighbouring thumbs apart. @default 0 */
  minStepsBetweenThumbs?: MaybeRefOrGetter<number | undefined>;
  /** How many steps PageUp/PageDown and Shift+Arrow take. @default 10 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** @default 'horizontal' */
  orientation?: MaybeRefOrGetter<SliderOrientation | undefined>;
  /** Reading direction: in `rtl` a horizontal slider grows to the left. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<SliderDirection | undefined>;
  /** Grows the other way: right to left (or left to right in `rtl`), top to bottom when vertical. */
  inverted?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; each thumb submits its value under it (`name[]` with several thumbs). */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** @default 'overflow' */
  thumbAlignment?: MaybeRefOrGetter<SliderThumbAlignment | undefined>;
  /** A readable text for each thumb's value (`aria-valuetext`). */
  valueText?: MaybeRefOrGetter<SliderValueText | undefined>;
  /** Extra key bindings for the thumbs; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<SliderAction> | undefined>;
  onBeforeChange?: (values: number[], details: ChangeDetails<SliderChangeReason>) => void;
  onChange?: (values: number[], details: ChangeDetails<SliderChangeReason>) => void;
  /** Called when an interaction ends with new values: a drag is released, or a key changed them. */
  onCommit?: (values: number[]) => void;
}

const sameValues = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

function toArray(value: number | number[] | null | undefined): number[] {
  if (Array.isArray(value))
    return value.slice();

  return typeof value === 'number' ? [value] : [];
}

/**
 * A slider (WAI-ARIA `slider`) for one value or a range of several, picked by
 * dragging along a track or with the keyboard. Values snap to `step`, stay
 * within `min`/`max` and keep their order (and `minStepsBetweenThumbs`
 * apart). Thumbs join through `useSliderThumb({ slider })`. Returns the
 * values, actions and the parts to bind: `root` (pointer handling), `track`
 * (the geometry pointer positions are measured on) and `range` (the filled
 * span).
 *
 * @example
 * const slider = useSlider({ modelValue: volume });
 * const thumb = useSliderThumb({ slider });
 * // <span v-bind="root" :ref="root.ref"><span v-bind="track" :ref="track.ref"><span v-bind="range" /></span>
 * //   <span v-bind="thumb.parts.thumb" :ref="thumb.parts.thumb.ref" aria-label="Volume" /></span>
 */
export function useSlider(options: UseSliderOptions = {}) {
  const element = useElement<HTMLElement>();
  const trackElement = useElement<HTMLElement>();
  const thumbs = shallowReactive<SliderThumbEntry[]>([]);

  const min = computed(() => toValue(options.min) ?? 0);
  const max = computed(() => toValue(options.max) ?? 100);
  const step = computed(() => toValue(options.step) ?? 1);
  const decimals = computed(() => decimalPlaces(step.value));
  const minStepsBetweenThumbs = computed(() => toValue(options.minStepsBetweenThumbs) ?? 0);
  const largeStep = computed(() => toValue(options.largeStep) ?? 10);
  const orientation = computed<SliderOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const inverted = computed(() => toValue(options.inverted) === true);
  const disabled = computed(() => toValue(options.disabled) === true);
  const thumbAlignment = computed<SliderThumbAlignment>(() => toValue(options.thumbAlignment) ?? 'overflow');

  const seed = toArray(options.defaultValue);
  const initial = seed.length > 0 ? seed : [toValue(options.min) ?? 0];

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonly(source) ? source as Ref<number[] | null | undefined> : undefined;

  const model = useControllable<number[], SliderChangeReason>({
    // `null` from outside counts as "no value", like `undefined`; so the
    // getter, and a writable ref is written back here.
    value: () => toValue(source) ?? undefined,
    defaultValue: initial,
    equals: sameValues,
    onBeforeChange: options.onBeforeChange,
    onChange: (values, details) => {
      if (writable)
        writable.value = values;

      options.onChange?.(values, details);
    },
  });

  const values = computed(() => model.value.value);

  /** Where a value sits on the track, in percent from the start. */
  function percentOf(value: number): number {
    const range = max.value - min.value;
    return range === 0 ? 0 : ((value - min.value) / range) * 100;
  }

  /**
   * Whether the start edge of the track holds the high end: the slider grows
   * to the left (`rtl` or `inverted`), or upwards when vertical (unless
   * `inverted`).
   */
  const flipped = computed(() => (orientation.value === 'horizontal' ? (dir.value === 'rtl') !== inverted.value : !inverted.value));

  const snap = (value: number) => clamp(roundToStep(value, step.value, min.value, decimals.value), min.value, max.value);

  /**
   * Sets every value at once: snapped, clamped and sorted. Refused when the
   * values end up closer than `minStepsBetweenThumbs`.
   */
  function setValues(next: number[], details?: ChangeInit<SliderChangeReason>): boolean {
    if (disabled.value)
      return false;

    const normalized = next.map(snap).sort((a, b) => a - b);

    if (!hasMinStepsBetweenSortedValues(normalized, minStepsBetweenThumbs.value, step.value))
      return false;

    return model.set(normalized, details);
  }

  /**
   * Moves one thumb's value: snapped to `step`, clamped to the bounds and to
   * its neighbours (so thumbs keep their order and `minStepsBetweenThumbs`).
   */
  function setThumbValue(index: number, raw: number, details?: ChangeInit<SliderChangeReason>): boolean {
    const current = values.value;

    if (disabled.value || index < 0 || index >= current.length)
      return false;

    const gap = minStepsBetweenThumbs.value * step.value;
    let next = snap(raw);
    const before = current[index - 1];
    const after = current[index + 1];

    if (before !== undefined)
      next = Math.max(next, before + gap);

    if (after !== undefined)
      next = Math.min(next, after - gap);

    next = clamp(next, min.value, max.value);

    if (next === current[index])
      return false;

    const candidate = current.slice();
    candidate[index] = next;

    return model.set(candidate, details);
  }

  /** Steps one thumb by `count` steps (negative: down). */
  const stepThumb = (index: number, count: number, details?: ChangeInit<SliderChangeReason>) =>
    setThumbValue(index, (values.value[index] ?? min.value) + count * step.value, details);

  const commit = () => options.onCommit?.(values.value.slice());

  /** Restores the initial values (on `form.reset()`). */
  const reset = () => model.set(initial, { reason: 'reset', source: 'user' });

  // Values outside new bounds are pulled back in.
  watch([min, max], ([low, high]) => {
    const current = values.value;
    const clamped = current.map(value => clamp(value, low, high));

    if (!sameValues(current, clamped))
      model.set(clamped, { reason: 'bounds', source: 'api' });
  });

  function register(entry: SliderThumbEntry): () => void {
    thumbs.push(entry);

    return () => {
      const index = thumbs.indexOf(entry);

      if (index !== -1)
        thumbs.splice(index, 1);
    };
  }

  const indexOf = (key: symbol) => thumbs.findIndex(entry => entry.key === key);

  // Keyboard: a physical action becomes a number of steps.
  function stepsOf(action: SliderAction): number | 'min' | 'max' | undefined {
    if (action === 'min' || action === 'max')
      return action;

    const large = largeStep.value;

    if (action === 'increaseLarge')
      return large;

    if (action === 'decreaseLarge')
      return -large;

    const big = action.endsWith('Large');
    const direction = big ? action.slice(0, -5) : action;
    const unit = big ? large : 1;
    const horizontal = orientation.value === 'horizontal';

    // Arrows along the axis follow what the user sees; across it, right and up increase (WAI-ARIA).
    if (direction === 'left' || direction === 'right') {
      const more = direction === 'right';
      return (horizontal && flipped.value ? !more : more) ? unit : -unit;
    }

    const more = direction === 'up';
    return (!horizontal && !flipped.value ? !more : more) ? unit : -unit;
  }

  const { resolve } = useKeymap<SliderAction>(DEFAULT_KEYMAP, () => toValue(options.keymap));

  /** Handles a key on the thumb at `index`; returns whether it was one of the slider's. */
  function onThumbKeydown(index: number, event: KeyboardEvent): boolean {
    if (disabled.value)
      return false;

    const action = resolve(event);
    const steps = action && stepsOf(action);

    if (steps === undefined)
      return false;

    event.preventDefault();
    const details = { reason: 'keyboard', source: 'user', event } as const;
    const changed = steps === 'min' || steps === 'max'
      ? setThumbValue(index, steps === 'min' ? min.value : max.value, details)
      : stepThumb(index, steps, details);

    if (changed)
      commit();

    return true;
  }

  // Pointer: the root captures the pointer and moves the thumb that was
  // pressed, or the closest one to a press on the track.
  let active = -1;
  let startValues: number[] = [];

  function valueAt(event: PointerEvent): number {
    const el = trackElement.el.value ?? element.el.value;

    if (!el)
      return min.value;

    const rect = el.getBoundingClientRect();
    const horizontal = orientation.value === 'horizontal';
    const size = horizontal ? rect.width : rect.height;

    if (size === 0)
      return min.value;

    let offset = horizontal ? event.clientX - rect.left : event.clientY - rect.top;

    if (flipped.value)
      offset = size - offset;

    return scaleLinear(offset, 0, size, min.value, max.value);
  }

  function thumbIndexOf(target: EventTarget | null): number {
    if (!(target instanceof Node))
      return -1;

    return thumbs.findIndex(entry => entry.el()?.contains(target));
  }

  function endDrag(event: PointerEvent): void {
    if (active === -1)
      return;

    active = -1;

    try {
      (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
    }
    catch {
      // The pointer is already gone.
    }

    if (!sameValues(startValues, values.value))
      commit();
  }

  const root = definePart(() => ({
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': orientation.value,
    dir: dir.value,
    onPointerdown: (event: PointerEvent) => {
      if (disabled.value || event.button !== 0)
        return;

      const raw = valueAt(event);
      const pressed = thumbIndexOf(event.target);
      const index = pressed === -1 ? getClosestValueIndex(values.value, raw) : pressed;

      event.preventDefault();
      active = index;
      startValues = values.value;

      try {
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
      }
      catch {
        // Not an active pointer (a synthetic event): moves are then only seen over the slider.
      }

      // A press on a thumb grabs it where it is; a press on the track moves the closest thumb there.
      if (pressed === -1)
        setThumbValue(index, raw, { reason: 'pointer', source: 'user', event });

      thumbs[index]?.el()?.focus();
    },
    onPointermove: (event: PointerEvent) => {
      if (active !== -1)
        setThumbValue(active, valueAt(event), { reason: 'pointer', source: 'user', event });
    },
    onPointerup: endDrag,
    onPointercancel: endDrag,
  }), element.setRef);

  const track = definePart(() => ({
    'data-disabled': disabled.value ? '' : undefined,
    'data-orientation': orientation.value,
  }), trackElement.setRef);

  const range = definePart(() => {
    const current = values.value;
    let start = 0;
    let end = 0;

    if (current.length === 1) {
      end = percentOf(current[0]!);
    }
    else if (current.length > 1) {
      start = percentOf(Math.min(...current));
      end = percentOf(Math.max(...current));
    }

    const low = `${start}%`;
    const high = `${100 - end}%`;
    const horizontal = orientation.value === 'horizontal';
    // The start of the range sits on the low end of the track.
    const lowEdge = horizontal ? (flipped.value ? 'right' : 'left') : (flipped.value ? 'bottom' : 'top');
    const highEdge = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }[lowEdge];

    return {
      'data-disabled': disabled.value ? '' : undefined,
      'data-orientation': orientation.value,
      style: { [lowEdge]: low, [highEdge]: high },
    };
  });

  useAgentDescriptor({
    kind: 'slider',
    // A single thumb carries the slider's name; a range is named by its root.
    element: () => (thumbs.length === 1 ? thumbs[0]!.el() : null) ?? element.el.value,
    state: () => ({ value: values.value.length === 1 ? values.value[0] : values.value.slice() }),
    disabled: () => disabled.value,
    actions: {
      setValue: (next: number | number[]) => {
        const changed = setValues(toArray(next), { reason: 'pointer', source: 'agent' });

        if (changed)
          commit();

        return changed;
      },
    },
  });

  return {
    /** The values, one per thumb, in ascending order. */
    values,
    min,
    max,
    step,
    largeStep,
    orientation,
    dir,
    inverted,
    disabled,
    thumbAlignment,
    /** Whether the high end of the track is at its start edge (left, or top when vertical). */
    flipped,
    /** The root element once bound. */
    element: element.el,
    name: () => toValue(options.name),
    form: () => toValue(options.form),
    valueText: () => toValue(options.valueText),
    percentOf,
    setValues,
    setThumbValue,
    stepThumb,
    commit,
    reset,
    register,
    indexOf,
    onThumbKeydown,
    parts: { root, track, range },
  };
}

export type UseSliderReturn = ReturnType<typeof useSlider>;

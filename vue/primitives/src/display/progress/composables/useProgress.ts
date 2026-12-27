import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { ProgressState } from './context';
import { useControllable } from '@robonen/vue';
import { computed, isReadonly, isRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { DEFAULT_MAX, isFiniteNumber, resolveMax, resolveValue } from './utils';

export type ProgressChangeReason = 'programmatic';

export type ProgressLabelFormatter = (value: number | null, max: number) => string | undefined;

function defaultValueLabel(value: number | null, max: number): string | undefined {
  return value === null ? undefined : `${Math.round((value / max) * 100)}%`;
}

export interface UseProgressOptions {
  /** Controlled completion value (`null` denotes an indeterminate bar). */
  modelValue?: MaybeRefOrGetter<number | null | undefined>;
  /** Initial uncontrolled completion value (`null` by default). @default null */
  defaultValue?: number | null;
  /** Controlled maximum value (`> 0`). @default 100 */
  max?: MaybeRefOrGetter<number | undefined>;
  /** Initial uncontrolled maximum value. @default 100 */
  defaultMax?: number;
  /**
   * Builds `aria-valuetext` describing the current value in human-readable form.
   * @default `(v, m) => v === null ? undefined : `${Math.round((v / m) * 100)}%``
   */
  getValueLabel?: ProgressLabelFormatter;
  /** Alias of `getValueLabel` feeding `aria-valuetext`. */
  getValueText?: ProgressLabelFormatter;
  /**
   * Accessible name rendered as `aria-label` (static string or `(value, max) => string | undefined`).
   */
  accessibleLabel?: MaybeRefOrGetter<string | ProgressLabelFormatter | undefined>;
  onBeforeChange?: (value: number | null, details: ChangeDetails<ProgressChangeReason>) => void;
  onChange?: (value: number | null, details: ChangeDetails<ProgressChangeReason>) => void;
  onMaxChange?: (max: number, details: ChangeDetails<ProgressChangeReason>) => void;
}

/**
 * Accessible `role="progressbar"` state & bindings: validates and clamps
 * `value` (`[0, max]` or `null` when indeterminate) and `max` (`> 0`), derives
 * `state` (`'indeterminate' | 'loading' | 'complete'`), `progress`,
 * `percentage`, `valueText` (`aria-valuetext`), and `ariaLabel` (`aria-label`),
 * and exposes read-only progress state to the agent bridge.
 */
export function useProgress(options: UseProgressOptions = {}) {
  const element = useElement<HTMLElement>();
  const indicatorElement = useElement<HTMLElement>();

  const writableMax = isRef(options.max) && !isReadonly(options.max)
    ? (options.max as Ref<number | undefined>)
    : undefined;

  const maxModel = useControllable<number, ProgressChangeReason>({
    value: () => {
      const raw = toValue(options.max);
      return raw === undefined ? undefined : resolveMax(raw);
    },
    defaultValue: options.defaultMax === undefined ? DEFAULT_MAX : resolveMax(options.defaultMax),
    onChange: (next, details) => {
      if (writableMax)
        writableMax.value = next;
      options.onMaxChange?.(next, details);
    },
  });

  const max = computed<number>(() => {
    const raw = toValue(options.max);
    if (raw !== undefined)
      return resolveMax(raw);
    return maxModel.value.value;
  });

  const writableValue = isRef(options.modelValue) && !isReadonly(options.modelValue)
    ? (options.modelValue as Ref<number | null | undefined>)
    : undefined;

  const valueModel = useControllable<number | null, ProgressChangeReason>({
    value: () => {
      const raw = toValue(options.modelValue);
      return raw === undefined ? undefined : resolveValue(raw, max.value);
    },
    defaultValue: options.defaultValue === undefined ? null : resolveValue(options.defaultValue, max.value),
    onBeforeChange: options.onBeforeChange,
    onChange: (next, details) => {
      if (writableValue)
        writableValue.value = next;
      options.onChange?.(next, details);
    },
  });

  const value = computed<number | null>(() => {
    const raw = toValue(options.modelValue);
    if (raw !== undefined)
      return resolveValue(raw, max.value);
    return resolveValue(valueModel.value.value, max.value);
  });

  const state = computed<ProgressState>(() => {
    const v = value.value;
    if (v === null)
      return 'indeterminate';
    if (v >= max.value)
      return 'complete';
    return 'loading';
  });

  const progress = computed<number | null>(() =>
    value.value === null ? null : value.value / max.value);

  const percentage = computed<number | null>(() =>
    progress.value === null ? null : Math.round(progress.value * 100));

  const valueText = computed<string | undefined>(() => {
    const fmt = options.getValueText ?? options.getValueLabel ?? defaultValueLabel;
    return fmt(value.value, max.value);
  });

  const ariaLabel = computed<string | undefined>(() => {
    const raw = isRef(options.accessibleLabel)
      ? options.accessibleLabel.value
      : typeof options.accessibleLabel === 'function' && options.accessibleLabel.length === 0
        ? (options.accessibleLabel as () => string | ProgressLabelFormatter | undefined)()
        : options.accessibleLabel;
    if (typeof raw === 'function')
      return (raw as ProgressLabelFormatter)(value.value, max.value);
    return raw;
  });

  function setValue(next: number | null | undefined, details?: ChangeInit<ProgressChangeReason>): boolean {
    return valueModel.set(
      resolveValue(next, max.value),
      details ?? { reason: 'programmatic', source: 'api' },
    );
  }

  function setMax(next: number, details?: ChangeInit<ProgressChangeReason>): boolean {
    return maxModel.set(
      resolveMax(next),
      details ?? { reason: 'programmatic', source: 'api' },
    );
  }

  const root = definePart(() => {
    const v = value.value;
    const m = max.value;
    return {
      role: 'progressbar' as const,
      'aria-valuemin': 0,
      'aria-valuemax': m,
      'aria-valuenow': isFiniteNumber(v) ? v : undefined,
      'aria-valuetext': valueText.value,
      'aria-label': ariaLabel.value,
      'data-state': state.value,
      'data-value': isFiniteNumber(v) ? v : undefined,
      'data-max': m,
      'data-primitives-progress-root': '',
    };
  }, element.setRef);

  const indicator = definePart(() => {
    const v = value.value;
    return {
      'data-state': state.value,
      'data-value': isFiniteNumber(v) ? v : undefined,
      'data-max': max.value,
      'data-primitives-progress-indicator': '',
    };
  }, indicatorElement.setRef);

  useAgentDescriptor({
    kind: 'progress',
    element: () => element.el.value,
    state: () => ({
      value: value.value,
      max: max.value,
      state: state.value,
      percentage: percentage.value,
    }),
    actions: {},
  });

  return {
    value,
    max,
    state,
    progress,
    percentage,
    valueText,
    ariaLabel,
    setValue,
    setMax,
    element: element.el,
    indicatorElement: indicatorElement.el,
    parts: {
      root,
      indicator,
    },
  };
}

export type UseProgressReturn = ReturnType<typeof useProgress>;

export type ProgressMembership = Pick<
  UseProgressReturn,
  'value' | 'max' | 'state' | 'progress' | 'percentage' | 'valueText'
>;

export interface UseProgressIndicatorOptions {
  /** Parent progress bar (`useProgress`). */
  progress: ProgressMembership;
}

/**
 * Visual fill indicator part inside `useProgress`, exposing `data-state`,
 * `data-value`, and `data-max` alongside its own DOM ref.
 */
export function useProgressIndicator(options: UseProgressIndicatorOptions) {
  const { progress: bar } = options;
  const element = useElement<HTMLElement>();

  const indicator = definePart(() => {
    const v = bar.value.value;
    return {
      'data-state': bar.state.value,
      'data-value': isFiniteNumber(v) ? v : undefined,
      'data-max': bar.max.value,
      'data-primitives-progress-indicator': '',
    };
  }, element.setRef);

  return {
    value: bar.value,
    max: bar.max,
    state: bar.state,
    progress: bar.progress,
    percentage: bar.percentage,
    valueText: bar.valueText,
    element: element.el,
    parts: {
      indicator,
    },
  };
}

export type UseProgressIndicatorReturn = ReturnType<typeof useProgressIndicator>;

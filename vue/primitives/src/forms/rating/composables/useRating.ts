import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { clamp, range, roundToStep } from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider';

export type RatingChangeReason = 'press' | 'keyboard' | 'clear' | 'reset' | 'programmatic';
export type RatingKeyAction = 'increment' | 'decrement' | 'min' | 'max' | 'clear';
export type RatingItemState = 'empty' | 'half' | 'full';

const DEFAULT_RATING_KEYMAP: Record<string, RatingKeyAction> = {
  ArrowRight: 'increment',
  ArrowUp: 'increment',
  ArrowLeft: 'decrement',
  ArrowDown: 'decrement',
  Home: 'min',
  End: 'max',
  Backspace: 'clear',
  Delete: 'clear',
  0: 'clear',
};

export interface UseRatingOptions {
  /** Controlled rating score (`0..max`). */
  modelValue?: MaybeRefOrGetter<number | undefined>;
  /** Initial uncontrolled rating score. @default 0 */
  defaultValue?: number;
  /** Maximum number of items (stars). @default 5 */
  max?: MaybeRefOrGetter<number | undefined>;
  /** Enable half-step precision (`0.5`). @default false */
  allowHalf?: MaybeRefOrGetter<boolean | undefined>;
  /** Allow clearing back to `0` by clicking the current rating or pressing `0`/`Backspace`. @default true */
  allowClear?: MaybeRefOrGetter<boolean | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; renders an inert hidden `<input>` and integrates with `form.reset()`. */
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<RatingKeyAction> | undefined>;
  onBeforeChange?: (value: number, details: ChangeDetails<RatingChangeReason>) => void;
  onChange?: (value: number, details: ChangeDetails<RatingChangeReason>) => void;
  onHover?: (value: number | null) => void;
}

export function useRating(options: UseRatingOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'rating');
  const max = computed(() => Math.max(1, Math.trunc(toValue(options.max) ?? 5)));
  const allowHalf = computed(() => toValue(options.allowHalf) === true);
  const allowClear = computed(() => toValue(options.allowClear) !== false);
  const step = computed(() => allowHalf.value ? 0.5 : 1);
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);

  const normalize = (v: number): number => {
    if (!Number.isFinite(v))
      return 0;
    const snapped = roundToStep(v, step.value);
    return clamp(snapped, 0, max.value);
  };

  const initialDefault = normalize(options.defaultValue ?? 0);

  const model = useControllable<number, RatingChangeReason>({
    value: options.modelValue,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<number>(() => normalize(model.value.value));
  const hoveredValue = shallowRef<number | null>(null);
  const isHovering = computed<boolean>(() => hoveredValue.value !== null);
  const displayValue = computed<number>(() => hoveredValue.value ?? value.value);
  const items = computed<number[]>(() => range(1, max.value + 1));

  function setHover(next: number | null): void {
    if (disabled.value || readonly.value)
      return;
    const normalized = next === null ? null : normalize(next);
    if (hoveredValue.value !== normalized) {
      hoveredValue.value = normalized;
      options.onHover?.(normalized);
    }
  }

  function setValue(next: number, init?: ChangeInit<RatingChangeReason>): boolean {
    if (disabled.value || readonly.value)
      return false;
    const clamped = normalize(next);
    return model.set(clamped, init ?? { reason: 'programmatic', source: 'api' });
  }

  function selectValue(target: number, event?: Event): boolean {
    if (disabled.value || readonly.value)
      return false;
    const clamped = normalize(target);
    if (allowClear.value && clamped === value.value)
      return model.set(0, { reason: 'clear', source: 'user', event });
    return model.set(clamped, { reason: 'press', source: 'user', event });
  }

  const { resolve: resolveKey } = useKeymap(DEFAULT_RATING_KEYMAP, () => toValue(options.keymap));

  function focusItemForValue(targetValue: number): void {
    const idx = Math.max(1, Math.ceil(targetValue));
    element.el.value?.querySelector<HTMLElement>(`[data-rating-item][data-index="${idx}"]`)?.focus({ preventScroll: true });
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (disabled.value || readonly.value)
      return;
    const action = resolveKey(event);
    if (!action)
      return;

    event.preventDefault();
    const isHorizontalArrow = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const rtlFlip = isHorizontalArrow && dir.value === 'rtl' ? -1 : 1;
    const minAllowed = allowClear.value ? 0 : step.value;

    let nextVal: number | undefined;
    if (action === 'increment')
      nextVal = clamp(value.value + step.value * rtlFlip, minAllowed, max.value);
    else if (action === 'decrement')
      nextVal = clamp(value.value - step.value * rtlFlip, minAllowed, max.value);
    else if (action === 'min')
      nextVal = minAllowed;
    else if (action === 'max')
      nextVal = max.value;
    else if (action === 'clear' && allowClear.value)
      nextVal = 0;

    if (nextVal !== undefined) {
      const reason: RatingChangeReason = action === 'clear' ? 'clear' : 'keyboard';
      if (setValue(nextVal, { reason, source: 'user', event }))
        focusItemForValue(nextVal);
    }
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => (value.value > 0 ? String(value.value) : ''),
    onReset: () => {
      model.set(initialDefault, { reason: 'reset', source: 'user' });
    },
  });

  function onRootPointerleave(): void {
    setHover(null);
  }

  const root = definePart(() => ({
    id: id.value,
    role: 'radiogroup' as const,
    dir: dir.value,
    'aria-disabled': disabled.value || undefined,
    'aria-readonly': readonly.value || undefined,
    'aria-required': required.value || undefined,
    'data-rating': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-hovering': isHovering.value ? '' : undefined,
    onPointerleave: onRootPointerleave,
  }), element.setRef);

  useAgentDescriptor({
    kind: 'rating',
    element: () => element.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value,
      max: max.value,
      allowHalf: allowHalf.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        const num = typeof raw === 'number' ? raw : Number(raw);
        if (Number.isFinite(num))
          setValue(num, { reason: 'programmatic', source: 'agent' });
      },
      clear: () => {
        if (allowClear.value)
          setValue(0, { reason: 'clear', source: 'agent' });
      },
    },
  });

  return {
    id,
    value,
    hoveredValue,
    isHovering,
    displayValue,
    max,
    items,
    allowHalf,
    allowClear,
    step,
    dir,
    disabled,
    readonly,
    required,
    hasInput: formControl.hasInput,
    element: element.el,
    setValue,
    selectValue,
    setHover,
    handleKeydown,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseRatingReturn = ReturnType<typeof useRating>;

export interface UseRatingItemOptions {
  /** Enclosing rating (`useRating`). */
  rating: UseRatingReturn;
  /** 1-based item index (`1..max`). */
  index: MaybeRefOrGetter<number>;
}

export function useRatingItem(options: UseRatingItemOptions) {
  const { rating } = options;
  const element = useElement<HTMLElement>();
  const index = computed(() => Math.max(1, Math.trunc(toValue(options.index))));

  const state = computed<RatingItemState>(() => {
    const v = rating.displayValue.value;
    const i = index.value;
    if (v >= i)
      return 'full';
    if (rating.allowHalf.value && v >= i - 0.5)
      return 'half';
    return 'empty';
  });

  const checked = computed<boolean>(() => {
    const v = rating.value.value;
    const i = index.value;
    return v === i || (rating.allowHalf.value && v === i - 0.5);
  });

  const isTabStop = computed<boolean>(() => {
    if (rating.disabled.value)
      return false;
    const active = Math.ceil(rating.value.value);
    return active === 0 ? index.value === 1 : active === index.value;
  });

  function resolvePointerValue(event: MouseEvent | PointerEvent): number {
    const i = index.value;
    if (!rating.allowHalf.value)
      return i;
    const rect = element.el.value?.getBoundingClientRect();
    if (!rect || rect.width <= 0)
      return i;
    const ratio = (event.clientX - rect.left) / rect.width;
    const isFirstHalf = rating.dir.value === 'rtl' ? ratio > 0.5 : ratio < 0.5;
    return isFirstHalf ? i - 0.5 : i;
  }

  function onItemPointermove(event: PointerEvent): void {
    rating.setHover(resolvePointerValue(event));
  }

  function onItemClick(event: MouseEvent): void {
    rating.selectValue(resolvePointerValue(event), event);
  }

  function onItemKeydown(event: KeyboardEvent): void {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      rating.selectValue(index.value, event);
      return;
    }
    rating.handleKeydown(event);
  }

  const ariaLabel = computed(() => {
    const i = index.value;
    const labelNum = rating.allowHalf.value && checked.value && rating.value.value === i - 0.5 ? i - 0.5 : i;
    return `${labelNum} out of ${rating.max.value}`;
  });

  const isHighlighted = computed(() => rating.isHovering.value && state.value !== 'empty');

  const item = definePart(() => ({
    role: 'radio' as const,
    tabindex: rating.disabled.value ? undefined : (isTabStop.value ? 0 : -1),
    'aria-checked': checked.value,
    'aria-label': ariaLabel.value,
    'aria-disabled': rating.disabled.value || undefined,
    'data-rating-item': '',
    'data-index': index.value,
    'data-state': state.value,
    'data-highlighted': isHighlighted.value ? '' : undefined,
    'data-disabled': rating.disabled.value ? '' : undefined,
    'data-readonly': rating.readonly.value ? '' : undefined,
    onPointermove: onItemPointermove,
    onClick: onItemClick,
    onKeydown: onItemKeydown,
  }), element.setRef);

  return {
    index,
    state,
    checked,
    element: element.el,
    parts: { item },
  };
}

export type UseRatingItemReturn = ReturnType<typeof useRatingItem>;

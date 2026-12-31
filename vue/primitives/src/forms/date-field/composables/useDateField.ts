import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import { byDocumentOrder } from '@robonen/platform/browsers';
import { formatIntlDateParts } from '@robonen/platform/multi';
import {
  clamp,
  getDaysInMonth,
  isAfterDay,
  isBeforeDay,
  isSameDay,
  parseIsoDate,
  toDateOnly,
  toIsoDate,
  wrap,
} from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection, useLocale } from '../../../utilities/config-provider';

export type EditableDateFieldSegmentPart = 'year' | 'month' | 'day';
export type DateFieldSegmentPart = EditableDateFieldSegmentPart | 'literal';
export type DateFieldChangeReason = 'input' | 'step' | 'clear' | 'reset' | 'programmatic';
export type DateFieldKeyAction =
  | 'increment'
  | 'decrement'
  | 'incrementPage'
  | 'decrementPage'
  | 'min'
  | 'max'
  | 'prev'
  | 'next'
  | 'clear';

export interface DateFieldSegmentDescriptor {
  part: DateFieldSegmentPart;
  value: string;
  isPlaceholder: boolean;
}

export interface DateFieldDraft {
  year: number | null;
  month: number | null;
  day: number | null;
}

export interface RegisteredDateFieldSegment {
  part: EditableDateFieldSegmentPart;
  element: ShallowRef<HTMLElement | null>;
}

const DEFAULT_DATE_KEYMAP: Record<string, DateFieldKeyAction> = {
  ArrowUp: 'increment',
  ArrowDown: 'decrement',
  PageUp: 'incrementPage',
  PageDown: 'decrementPage',
  Home: 'min',
  End: 'max',
  ArrowLeft: 'prev',
  ArrowRight: 'next',
  Backspace: 'clear',
  Delete: 'clear',
};

const SEGMENT_LABELS: Record<EditableDateFieldSegmentPart, string> = {
  year: 'Year',
  month: 'Month',
  day: 'Day',
};

const pad2 = (n: number): string => (n < 10 ? `0${n}` : String(n));
const pad4 = (n: number): string => String(n).padStart(4, '0');
const SAMPLE_DATE = new Date(2026, 5, 15);
const DATE_PARTS_OPTS: Intl.DateTimeFormatOptions = { year: 'numeric', month: '2-digit', day: '2-digit' };

interface DateTemplateToken {
  part: DateFieldSegmentPart;
  literal: string;
}

const dateTemplateCache = new Map<string, readonly DateTemplateToken[]>();

function getDateTemplate(locale: string): readonly DateTemplateToken[] {
  const cached = dateTemplateCache.get(locale);
  if (cached)
    return cached;
  const rawParts = formatIntlDateParts(SAMPLE_DATE, DATE_PARTS_OPTS, locale);
  const tokens: DateTemplateToken[] = [];
  for (let i = 0; i < rawParts.length; i++) {
    const p = rawParts[i]!;
    if (p.type === 'year' || p.type === 'month' || p.type === 'day')
      tokens.push({ part: p.type, literal: '' });
    else if (p.type === 'literal')
      tokens.push({ part: 'literal', literal: p.value });
  }
  dateTemplateCache.set(locale, tokens);
  return tokens;
}

function draftFromDate(date: Date | null | undefined): DateFieldDraft {
  if (!date || Number.isNaN(date.getTime()))
    return { year: null, month: null, day: null };
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

function dateFromDraft(draft: DateFieldDraft): Date | null {
  if (draft.year === null || draft.month === null || draft.day === null)
    return null;
  const refMonth = new Date(draft.year, draft.month - 1, 1);
  refMonth.setFullYear(draft.year);
  const maxDay = getDaysInMonth(refMonth);
  const result = new Date(draft.year, draft.month - 1, clamp(draft.day, 1, maxDay));
  result.setFullYear(draft.year);
  return result;
}

function buildDateSegments(draft: DateFieldDraft, locale: string): DateFieldSegmentDescriptor[] {
  const tokens = getDateTemplate(locale);
  const out: DateFieldSegmentDescriptor[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!;
    if (token.part === 'year') {
      out.push({
        part: 'year',
        value: draft.year === null ? 'yyyy' : pad4(draft.year),
        isPlaceholder: draft.year === null,
      });
    }
    else if (token.part === 'month') {
      out.push({
        part: 'month',
        value: draft.month === null ? 'mm' : pad2(draft.month),
        isPlaceholder: draft.month === null,
      });
    }
    else if (token.part === 'day') {
      out.push({
        part: 'day',
        value: draft.day === null ? 'dd' : pad2(draft.day),
        isPlaceholder: draft.day === null,
      });
    }
    else {
      out.push({ part: 'literal', value: token.literal, isPlaceholder: false });
    }
  }
  return out;
}

export interface UseDateFieldOptions {
  /** Controlled date value (`Date | null`). */
  modelValue?: MaybeRefOrGetter<Date | null | undefined>;
  /** Initial uncontrolled date value. */
  defaultValue?: Date | null;
  /** Fallback date used when stepping an empty segment. @default today */
  placeholder?: MaybeRefOrGetter<Date | undefined>;
  minValue?: MaybeRefOrGetter<Date | null | undefined>;
  maxValue?: MaybeRefOrGetter<Date | null | undefined>;
  locale?: MaybeRefOrGetter<string | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<DateFieldKeyAction> | undefined>;
  /** Set to `false` when embedded inside `useDateRangeField`. @default true */
  agent?: boolean;
  /** Optional accessible label prefix for segments (e.g. `'Start'` or `'End'`). */
  labelPrefix?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: Date | null, details: ChangeDetails<DateFieldChangeReason>) => void;
  onChange?: (value: Date | null, details: ChangeDetails<DateFieldChangeReason>) => void;
}

export function useDateField(options: UseDateFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'date-field');
  const locale = useLocale(computed(() => toValue(options.locale)));
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);
  const placeholder = computed<Date>((prev) => {
    const next = toDateOnly(toValue(options.placeholder) ?? new Date(2026, 0, 1));
    return prev && isSameDay(prev, next) ? prev : next;
  });

  const defaultNormalized = options.defaultValue ? toDateOnly(options.defaultValue) : null;

  const model = useControllable<Date | null, DateFieldChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : (v ? toDateOnly(v) : null);
    }),
    defaultValue: defaultNormalized,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<Date | null>(() => model.value.value);
  const draft = shallowRef<DateFieldDraft>(draftFromDate(value.value));

  watch(value, (next) => {
    const cur = dateFromDraft(draft.value);
    const same = (next === null && cur === null) || (next !== null && cur !== null && isSameDay(next, cur));
    if (!same)
      draft.value = draftFromDate(next);
  }, { flush: 'sync' });

  const isInvalid = computed<boolean>(() => {
    const v = value.value;
    if (!v)
      return false;
    const min = toValue(options.minValue);
    const max = toValue(options.maxValue);
    if (min && isBeforeDay(v, min))
      return true;
    if (max && isAfterDay(v, max))
      return true;
    return false;
  });

  const formatted = computed<string>(() => (value.value ? toIsoDate(value.value) : ''));
  const segments = computed<DateFieldSegmentDescriptor[]>((prev) => {
    const next = buildDateSegments(draft.value, locale.value);
    if (!prev || prev.length !== next.length)
      return next;
    let allSame = true;
    for (let i = 0; i < next.length; i++) {
      const a = prev[i]!;
      const b = next[i]!;
      if (a.part === b.part && a.value === b.value && a.isPlaceholder === b.isPlaceholder)
        next[i] = a;
      else
        allSame = false;
    }
    return allSame ? prev : next;
  });

  const registeredSegments = shallowRef<RegisteredDateFieldSegment[]>([]);

  function registerSegment(entry: RegisteredDateFieldSegment): () => void {
    registeredSegments.value.push(entry);
    triggerRef(registeredSegments);
    return () => {
      const idx = registeredSegments.value.indexOf(entry);
      if (idx !== -1) {
        registeredSegments.value.splice(idx, 1);
        triggerRef(registeredSegments);
      }
    };
  }

  function focusSegmentOffset(from: HTMLElement | null, step: -1 | 1): void {
    if (!from)
      return;
    const ordered = registeredSegments.value
      .map(s => s.element.value)
      .filter((el): el is HTMLElement => el !== null)
      .sort(byDocumentOrder);
    const idx = ordered.indexOf(from);
    if (idx !== -1)
      ordered[idx + step]?.focus({ preventScroll: true });
  }

  function maxDayForDraft(d: DateFieldDraft): number {
    const y = d.year ?? placeholder.value.getFullYear();
    const m = d.month ?? placeholder.value.getMonth() + 1;
    const refMonth = new Date(y, m - 1, 1);
    refMonth.setFullYear(y);
    return getDaysInMonth(refMonth);
  }

  function applyDraft(nextDraft: DateFieldDraft, init: ChangeInit<DateFieldChangeReason>): void {
    if (nextDraft.day !== null)
      nextDraft.day = clamp(nextDraft.day, 1, maxDayForDraft(nextDraft));
    const complete = dateFromDraft(nextDraft);
    if (complete !== null) {
      if (!value.value || !isSameDay(complete, value.value)) {
        const accepted = model.set(complete, init);
        if (!accepted)
          return;
      }
    }
    else if (value.value !== null) {
      const accepted = model.set(null, init);
      if (!accepted)
        return;
    }
    draft.value = nextDraft;
  }

  function setValue(next: Date | string | null, init?: ChangeInit<DateFieldChangeReason>): boolean {
    const parsed = typeof next === 'string'
      ? (next.trim() === '' ? null : parseIsoDate(next))
      : (next ? toDateOnly(next) : null);
    if (typeof next === 'string' && next.trim() !== '' && parsed === null)
      return false;
    const accepted = model.set(parsed, init ?? { reason: 'programmatic', source: 'api' });
    if (accepted)
      draft.value = draftFromDate(parsed);
    return accepted;
  }

  function clear(init?: ChangeInit<DateFieldChangeReason>): boolean {
    if (value.value === null) {
      draft.value = draftFromDate(null);
      return true;
    }
    const accepted = model.set(null, init ?? { reason: 'clear', source: 'api' });
    if (accepted)
      draft.value = draftFromDate(null);
    return accepted;
  }

  function stepSegment(part: EditableDateFieldSegmentPart, delta: number, event?: Event): void {
    if (disabled.value || readonly.value)
      return;
    const next: DateFieldDraft = { year: draft.value.year, month: draft.value.month, day: draft.value.day };
    if (part === 'year') {
      next.year = clamp((next.year ?? placeholder.value.getFullYear()) + delta, 1, 9999);
    }
    else if (part === 'month') {
      const base = next.month === null ? placeholder.value.getMonth() + 1 : next.month;
      next.month = next.month === null ? base : wrap(base + delta, 1, 12);
    }
    else {
      const maxDay = maxDayForDraft(next);
      const base = next.day === null ? placeholder.value.getDate() : next.day;
      next.day = next.day === null ? clamp(base, 1, maxDay) : wrap(base + delta, 1, maxDay);
    }
    applyDraft(next, { reason: 'step', source: 'user', event });
  }

  function setSegmentValue(part: EditableDateFieldSegmentPart, val: number | null, event?: Event): void {
    if (disabled.value || readonly.value)
      return;
    const next: DateFieldDraft = { ...draft.value };
    next[part] = val;
    applyDraft(next, { reason: val === null ? 'clear' : 'input', source: 'user', event });
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => formatted.value,
    onReset: () => {
      draft.value = draftFromDate(defaultNormalized);
      model.set(defaultNormalized, { reason: 'reset', source: 'user' });
    },
  });

  const labelPrefix = computed(() => toValue(options.labelPrefix));

  const root = definePart(() => ({
    id: id.value,
    role: 'group' as const,
    dir: dir.value,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-invalid': isInvalid.value ? '' : undefined,
    'data-date-field': '',
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'date-field',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        value: formatted.value || null,
        invalid: isInvalid.value,
      }),
      actions: {
        setValue: (raw: unknown) => {
          if (disabled.value || readonly.value)
            return;
          if (raw === null || raw === '')
            clear({ reason: 'clear', source: 'agent' });
          else if (typeof raw === 'string' || raw instanceof Date)
            setValue(raw, { reason: 'input', source: 'agent' });
        },
        clear: () => {
          if (!disabled.value && !readonly.value)
            clear({ reason: 'clear', source: 'agent' });
        },
      },
    });
  }

  return {
    id,
    value,
    draft,
    formatted,
    segments,
    isInvalid,
    locale,
    dir,
    disabled,
    readonly,
    required,
    hasInput: formControl.hasInput,
    labelPrefix,
    element: element.el,
    keymap: options.keymap,
    maxDayForDraft,
    setValue,
    clear,
    stepSegment,
    setSegmentValue,
    registerSegment,
    focusSegmentOffset,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseDateFieldReturn = ReturnType<typeof useDateField>;

export interface UseDateFieldSegmentOptions {
  field: UseDateFieldReturn;
  part: MaybeRefOrGetter<DateFieldSegmentPart>;
}

export function useDateFieldSegment(options: UseDateFieldSegmentOptions) {
  const { field } = options;
  const element = useElement<HTMLElement>();
  const part = computed(() => toValue(options.part));
  const isEditable = computed(() => part.value !== 'literal');
  const { resolve: resolveKey } = useKeymap(DEFAULT_DATE_KEYMAP, () => toValue(field.keymap));

  let unregister: (() => void) | null = null;
  watch(part, (p) => {
    unregister?.();
    unregister = null;
    if (p !== 'literal')
      unregister = field.registerSegment({ part: p, element: element.el });
  }, { immediate: true, flush: 'sync' });
  onScopeDispose(() => {
    unregister?.();
  });

  let digitBuffer = '';

  const descriptor = computed<DateFieldSegmentDescriptor | undefined>((prev) => {
    const next = field.segments.value.find(s => s.part === part.value);
    if (prev && next && prev.part === next.part && prev.value === next.value && prev.isPlaceholder === next.isPlaceholder)
      return prev;
    return next;
  });

  const bounds = computed<{ min: number; max: number; page: number; maxLen: number }>((prev) => {
    const p = part.value;
    const next = p === 'year'
      ? { min: 1, max: 9999, page: 10, maxLen: 4 }
      : p === 'month'
        ? { min: 1, max: 12, page: 3, maxLen: 2 }
        : { min: 1, max: field.maxDayForDraft(field.draft.value), page: 7, maxLen: 2 };
    if (prev && prev.min === next.min && prev.max === next.max && prev.page === next.page && prev.maxLen === next.maxLen)
      return prev;
    return next;
  });

  const numericValue = computed<number | undefined>(() => {
    const p = part.value;
    if (p === 'literal')
      return undefined;
    return field.draft.value[p] ?? undefined;
  });

  function onKeydown(event: KeyboardEvent): void {
    const p = part.value;
    if (p === 'literal' || field.disabled.value)
      return;

    const action = resolveKey(event);
    if (action) {
      event.preventDefault();
      digitBuffer = '';
      const rtlFlip = field.dir.value === 'rtl' ? -1 : 1;
      switch (action) {
        case 'prev':
          field.focusSegmentOffset(element.el.value, (-1 * rtlFlip) as -1 | 1);
          return;
        case 'next':
          field.focusSegmentOffset(element.el.value, (1 * rtlFlip) as -1 | 1);
          return;
        case 'increment':
          field.stepSegment(p, 1, event);
          return;
        case 'decrement':
          field.stepSegment(p, -1, event);
          return;
        case 'incrementPage':
          field.stepSegment(p, bounds.value.page, event);
          return;
        case 'decrementPage':
          field.stepSegment(p, -bounds.value.page, event);
          return;
        case 'min':
          field.setSegmentValue(p, bounds.value.min, event);
          return;
        case 'max':
          field.setSegmentValue(p, bounds.value.max, event);
          return;
        case 'clear':
          field.setSegmentValue(p, null, event);
          return;
      }
    }

    if (field.readonly.value || event.ctrlKey || event.metaKey || event.altKey)
      return;

    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      const { min, max, maxLen } = bounds.value;
      const candidate = (digitBuffer + event.key).slice(-maxLen);
      const parsed = Number(candidate);
      if (parsed >= min && parsed <= max)
        field.setSegmentValue(p, parsed, event);
      else if (Number(event.key) >= min && Number(event.key) <= max)
        field.setSegmentValue(p, Number(event.key), event);

      if (candidate.length >= maxLen || (maxLen === 2 && parsed * 10 > max)) {
        digitBuffer = '';
        field.focusSegmentOffset(element.el.value, 1);
      }
      else {
        digitBuffer = candidate;
      }
    }
  }

  function onBlur(): void {
    digitBuffer = '';
  }

  const segment = definePart(() => {
    const p = part.value;
    if (p === 'literal') {
      return {
        'aria-hidden': 'true' as const,
        'data-segment': 'literal',
      };
    }

    const isPlaceholder = descriptor.value?.isPlaceholder ?? true;
    const text = descriptor.value?.value ?? '';
    const prefix = field.labelPrefix.value;
    const ariaLabel = prefix ? `${prefix} ${SEGMENT_LABELS[p]}` : SEGMENT_LABELS[p];
    return {
      role: 'spinbutton' as const,
      tabindex: field.disabled.value ? undefined : 0,
      'aria-label': ariaLabel,
      'aria-valuemin': bounds.value.min,
      'aria-valuemax': bounds.value.max,
      'aria-valuenow': numericValue.value,
      'aria-valuetext': isPlaceholder ? 'Empty' : text,
      'aria-disabled': field.disabled.value || undefined,
      'aria-readonly': field.readonly.value || undefined,
      'aria-required': field.required.value || undefined,
      'aria-invalid': field.isInvalid.value || undefined,
      inputmode: 'numeric' as const,
      'data-segment': p,
      'data-placeholder': isPlaceholder ? '' : undefined,
      'data-disabled': field.disabled.value ? '' : undefined,
      'data-readonly': field.readonly.value ? '' : undefined,
      onKeydown,
      onBlur,
    };
  }, element.setRef);

  return {
    part,
    isEditable,
    descriptor,
    element: element.el,
    parts: { segment },
  };
}

export type UseDateFieldSegmentReturn = ReturnType<typeof useDateFieldSegment>;

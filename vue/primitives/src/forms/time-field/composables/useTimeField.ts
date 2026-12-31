import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type {
  EditableTimeSegmentPart,
  TimeDraft,
  TimeFieldSegmentPart,
  TimeGranularity,
  TimeHourCycle,
  TimeSegmentDescriptor,
  TimeValue,
} from './time';
import { byDocumentOrder } from '@robonen/platform/browsers';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection, useLocale } from '../../../utilities/config-provider';
import {
  buildTimeSegments,
  detectHourCycle,
  draftFromTime,
  formatIsoTime,
  getDayPeriodLabels,
  isSameTime,
  isTimeInRange,
  normalizeTime,
  parseIsoTime,
  stepDraftSegment,
  timeFromDraft,
  to12Hour,
  to24Hour,
} from './time';

export type TimeFieldChangeReason = 'input' | 'step' | 'clear' | 'reset' | 'programmatic';
export type TimeSegmentKeyAction =
  | 'increment'
  | 'decrement'
  | 'incrementPage'
  | 'decrementPage'
  | 'min'
  | 'max'
  | 'prev'
  | 'next'
  | 'clear';

const DEFAULT_SEGMENT_KEYMAP: Record<string, TimeSegmentKeyAction> = {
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

const SEGMENT_LABELS: Record<EditableTimeSegmentPart, string> = {
  hour: 'Hour',
  minute: 'Minute',
  second: 'Second',
  dayPeriod: 'AM/PM',
};

export interface UseTimeFieldOptions {
  /** Controlled time value (`{ hour, minute, second? }` or `null`). */
  modelValue?: MaybeRefOrGetter<TimeValue | null | undefined>;
  /** Initial uncontrolled time value. */
  defaultValue?: TimeValue | null;
  /** Base time used when stepping an empty segment. @default { hour: 0, minute: 0, second: 0 } */
  placeholder?: MaybeRefOrGetter<TimeValue | undefined>;
  /** Minimum valid time (marks `isInvalid` when below). */
  minValue?: MaybeRefOrGetter<TimeValue | null | undefined>;
  /** Maximum valid time (marks `isInvalid` when above). */
  maxValue?: MaybeRefOrGetter<TimeValue | null | undefined>;
  /** Visible time precision (`'hour' | 'minute' | 'second'`). @default 'minute' */
  granularity?: MaybeRefOrGetter<TimeGranularity | undefined>;
  /** Force 12-hour or 24-hour clock; defaults to locale's convention. */
  hourCycle?: MaybeRefOrGetter<TimeHourCycle | undefined>;
  /** BCP-47 locale (inherits from `ConfigProvider`). */
  locale?: MaybeRefOrGetter<string | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; when set, renders an inert hidden input submitting ISO time. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Associated `<form>` id. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Optional explicit DOM id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Custom keyboard mapping overriding APG spinbutton defaults. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<TimeSegmentKeyAction> | undefined>;
  /** Set to `false` when embedded inside `useTimeRangeField`. @default true */
  agent?: boolean;
  /** Optional accessible label prefix for segments (e.g. `'Start'` or `'End'`). */
  labelPrefix?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: TimeValue | null, details: ChangeDetails<TimeFieldChangeReason>) => void;
  onChange?: (value: TimeValue | null, details: ChangeDetails<TimeFieldChangeReason>) => void;
}

export interface RegisteredTimeSegment {
  part: EditableTimeSegmentPart;
  element: ShallowRef<HTMLElement | null>;
}

export function useTimeField(options: UseTimeFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'time-field');
  const locale = useLocale(computed(() => toValue(options.locale)));
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);
  const granularity = computed<TimeGranularity>(() => toValue(options.granularity) ?? 'minute');
  const hourCycle = computed<TimeHourCycle>(() =>
    toValue(options.hourCycle) ?? detectHourCycle(locale.value));
  const placeholder = computed<TimeValue>((prev) => {
    const next = normalizeTime(toValue(options.placeholder) ?? { hour: 0, minute: 0, second: 0 });
    return prev && isSameTime(prev, next) ? prev : next;
  });

  const defaultNormalized = options.defaultValue ? normalizeTime(options.defaultValue) : null;

  const model = useControllable<TimeValue | null, TimeFieldChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : (v ? normalizeTime(v) : null);
    }),
    defaultValue: defaultNormalized,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<TimeValue | null>(() => model.value.value);
  const draft = shallowRef<TimeDraft>(draftFromTime(value.value));

  watch(value, (next) => {
    const fromDraft = timeFromDraft(draft.value, granularity.value);
    if (!isSameTime(next, fromDraft))
      draft.value = draftFromTime(next);
  }, { flush: 'sync' });

  const isInvalid = computed<boolean>(() => {
    const v = value.value;
    if (!v)
      return false;
    return !isTimeInRange(v, toValue(options.minValue), toValue(options.maxValue));
  });

  const formatted = computed<string>(() => formatIsoTime(value.value, granularity.value));

  const segments = computed<TimeSegmentDescriptor[]>((prev) => {
    const next = buildTimeSegments(draft.value, locale.value, granularity.value, hourCycle.value);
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

  const registeredSegments = shallowRef<RegisteredTimeSegment[]>([]);

  function registerSegment(entry: RegisteredTimeSegment): () => void {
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
    if (idx === -1)
      return;
    const next = ordered[idx + step];
    next?.focus({ preventScroll: true });
  }

  function applyDraft(nextDraft: TimeDraft, init: ChangeInit<TimeFieldChangeReason>): void {
    const complete = timeFromDraft(nextDraft, granularity.value);
    if (complete !== null) {
      if (!isSameTime(complete, value.value)) {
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

  function setValue(next: TimeValue | string | null, init?: ChangeInit<TimeFieldChangeReason>): boolean {
    const parsed = typeof next === 'string'
      ? (next.trim() === '' ? null : parseIsoTime(next))
      : (next ? normalizeTime(next) : null);
    if (typeof next === 'string' && next.trim() !== '' && parsed === null)
      return false;

    const resolvedInit = init ?? { reason: 'programmatic', source: 'api' };
    const accepted = model.set(parsed, resolvedInit);
    if (accepted)
      draft.value = draftFromTime(parsed);
    return accepted;
  }

  function clear(init?: ChangeInit<TimeFieldChangeReason>): boolean {
    if (value.value === null) {
      draft.value = draftFromTime(null);
      return true;
    }
    const accepted = model.set(null, init ?? { reason: 'clear', source: 'api' });
    if (accepted)
      draft.value = draftFromTime(null);
    return accepted;
  }

  function stepSegment(part: EditableTimeSegmentPart, delta: number, event?: Event): void {
    if (disabled.value || readonly.value)
      return;
    const nextDraft = stepDraftSegment(draft.value, part, delta, hourCycle.value, placeholder.value);
    applyDraft(nextDraft, { reason: 'step', source: 'user', event });
  }

  function setSegmentValue(
    part: EditableTimeSegmentPart,
    val: number | 'am' | 'pm' | null,
    event?: Event,
  ): void {
    if (disabled.value || readonly.value)
      return;
    const next: TimeDraft = { ...draft.value };
    if (part === 'hour') {
      if (val === null) {
        next.hour = null;
      }
      else if (typeof val === 'number') {
        if (hourCycle.value === 12) {
          const period = next.dayPeriod ?? (next.hour !== null && next.hour >= 12 ? 'pm' : 'am');
          next.hour = to24Hour(val, period);
          next.dayPeriod = period;
        }
        else {
          next.hour = val;
          next.dayPeriod = val >= 12 ? 'pm' : 'am';
        }
      }
    }
    else if (part === 'minute') {
      next.minute = typeof val === 'number' ? val : null;
    }
    else if (part === 'second') {
      next.second = typeof val === 'number' ? val : null;
    }
    else if (part === 'dayPeriod') {
      if (val === 'am' || val === 'pm') {
        next.dayPeriod = val;
        if (next.hour !== null)
          next.hour = to24Hour(to12Hour(next.hour), val);
      }
      else {
        next.dayPeriod = null;
      }
    }
    applyDraft(next, { reason: val === null ? 'clear' : 'input', source: 'user', event });
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => formatted.value,
    onReset: () => {
      draft.value = draftFromTime(defaultNormalized);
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
    'data-time-field': '',
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'time-field',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        value: formatted.value || null,
        hour: value.value?.hour ?? null,
        minute: value.value?.minute ?? null,
        second: value.value?.second ?? null,
        invalid: isInvalid.value,
      }),
      actions: {
        setValue: (raw: unknown) => {
          if (disabled.value || readonly.value)
            return;
          if (raw === null || raw === '') {
            clear({ reason: 'clear', source: 'agent' });
            return;
          }
          if (typeof raw === 'string') {
            setValue(raw, { reason: 'input', source: 'agent' });
            return;
          }
          if (typeof raw === 'object' && raw !== null && 'hour' in raw && 'minute' in raw) {
            const obj = raw as TimeValue;
            setValue(obj, { reason: 'input', source: 'agent' });
          }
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
    granularity,
    hourCycle,
    locale,
    dir,
    disabled,
    readonly,
    required,
    hasInput: formControl.hasInput,
    labelPrefix,
    element: element.el,
    keymap: options.keymap,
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

export type UseTimeFieldReturn = ReturnType<typeof useTimeField>;

export interface UseTimeFieldSegmentOptions {
  /** Enclosing time field (`useTimeField`). */
  field: UseTimeFieldReturn;
  /** Segment part (`'hour' | 'minute' | 'second' | 'dayPeriod' | 'literal'`). */
  part: MaybeRefOrGetter<TimeFieldSegmentPart>;
}

export function useTimeFieldSegment(options: UseTimeFieldSegmentOptions) {
  const { field } = options;
  const element = useElement<HTMLElement>();
  const part = computed(() => toValue(options.part));
  const isEditable = computed(() => part.value !== 'literal');

  const { resolve: resolveKey } = useKeymap(DEFAULT_SEGMENT_KEYMAP, () => toValue(field.keymap));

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

  const descriptor = computed<TimeSegmentDescriptor | undefined>((prev) => {
    const next = field.segments.value.find(s => s.part === part.value);
    if (prev && next && prev.part === next.part && prev.value === next.value && prev.isPlaceholder === next.isPlaceholder)
      return prev;
    return next;
  });

  const bounds = computed<{ min: number; max: number; page: number }>((prev) => {
    const p = part.value;
    const next = p === 'hour'
      ? (field.hourCycle.value === 12 ? { min: 1, max: 12, page: 2 } : { min: 0, max: 23, page: 2 })
      : (p === 'minute' || p === 'second')
          ? { min: 0, max: 59, page: 5 }
          : { min: 0, max: 1, page: 1 };
    if (prev && prev.min === next.min && prev.max === next.max && prev.page === next.page)
      return prev;
    return next;
  });

  const numericValue = computed<number | undefined>(() => {
    const p = part.value;
    const d = field.draft.value;
    if (p === 'hour') {
      if (d.hour === null)
        return undefined;
      return field.hourCycle.value === 12 ? to12Hour(d.hour) : d.hour;
    }
    if (p === 'minute')
      return d.minute ?? undefined;
    if (p === 'second')
      return d.second ?? undefined;
    if (p === 'dayPeriod')
      return d.dayPeriod === null ? undefined : (d.dayPeriod === 'pm' ? 1 : 0);
    return undefined;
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
          field.setSegmentValue(p, p === 'dayPeriod' ? 'am' : bounds.value.min, event);
          return;
        case 'max':
          field.setSegmentValue(p, p === 'dayPeriod' ? 'pm' : bounds.value.max, event);
          return;
        case 'clear':
          field.setSegmentValue(p, null, event);
          return;
      }
    }

    if (field.readonly.value || event.ctrlKey || event.metaKey || event.altKey)
      return;

    if (p === 'dayPeriod') {
      const lower = event.key.toLowerCase();
      const labels = getDayPeriodLabels(field.locale.value);
      const amFirst = labels.am[0]?.toLowerCase() ?? 'a';
      const pmFirst = labels.pm[0]?.toLowerCase() ?? 'p';
      if (lower === 'a' || lower === amFirst) {
        event.preventDefault();
        field.setSegmentValue('dayPeriod', 'am', event);
      }
      else if (lower === 'p' || lower === pmFirst) {
        event.preventDefault();
        field.setSegmentValue('dayPeriod', 'pm', event);
      }
      return;
    }

    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      const { min, max } = bounds.value;
      const candidate = digitBuffer + event.key;
      const parsed = Number(candidate);

      if (candidate.length === 1) {
        if (parsed >= min && parsed <= max)
          field.setSegmentValue(p, parsed, event);
        else if (parsed === 0 && min === 1)
          field.setSegmentValue(p, min, event);

        // Auto-advance if no valid two-digit number can start with this digit.
        if (parsed * 10 > max) {
          digitBuffer = '';
          field.focusSegmentOffset(element.el.value, 1);
        }
        else {
          digitBuffer = candidate;
        }
      }
      else {
        const clamped = parsed >= min && parsed <= max ? parsed : Number(event.key);
        if (clamped >= min && clamped <= max)
          field.setSegmentValue(p, clamped, event);
        digitBuffer = '';
        field.focusSegmentOffset(element.el.value, 1);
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
      inputmode: p === 'dayPeriod' ? undefined : ('numeric' as const),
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

export type UseTimeFieldSegmentReturn = ReturnType<typeof useTimeFieldSegment>;

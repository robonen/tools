import type { ChangeDetails, ChangeInit, ChangeSource } from '@robonen/vue';
import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { CalendarPageReason, UseCalendarOptions } from '../../calendar';
import type { DateStep, Granularity, HourCycle } from './dateField';
import { useControllable, useId } from '@robonen/vue';
import { computed, shallowReactive, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { useDateAdapter } from '../../../utilities/config-provider';
import { parseIsoDate, useCalendar } from '../../calendar';
import { hasTimeGranularity } from './dateField';

export type DatePickerOpenReason = 'press' | 'select' | 'escape' | 'outside' | 'close' | 'programmatic';
export type DatePickerChangeReason = 'select' | 'deselect' | 'field' | 'clear' | 'reset' | 'programmatic';

export interface UseDatePickerOptions
  extends Omit<
    UseCalendarOptions,
    'modelValue' | 'defaultValue' | 'multiple' | 'agent' | 'hostElement' | 'onBeforeChange' | 'onChange' | 'keepTimeOnSelect'
  > {
  /** Controlled selected date (`v-model`). */
  modelValue?: MaybeRefOrGetter<Date | undefined>;
  /** Initial uncontrolled selected date. */
  defaultValue?: Date;
  /** Controlled popover open state (`v-model:open`). */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** Initial uncontrolled open state. @default false */
  defaultOpen?: boolean;
  /** Modal popover (focus trap, outside pointer block, scroll lock, background hideOthers). @default false */
  modal?: MaybeRefOrGetter<boolean | undefined>;
  /** Hidden `<form>` input name for submission. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Associated external `<form>` id. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Explicit id forwarded to the validation control / field. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Require a committed date for native form validation. @default false */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Format serializing the hidden form input value (`'iso'` or custom function). @default 'iso' */
  valueFormat?: MaybeRefOrGetter<'iso' | ((d: Date) => string) | undefined>;
  /** Close the popover automatically when a complete date is committed. @default true */
  closeOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Smallest editable unit (`'day' | 'hour' | 'minute' | 'second'`). @default 'day' */
  granularity?: MaybeRefOrGetter<Granularity | undefined>;
  /** Hour cycle (`12 | 24`) for time segments; inferred from `locale` when omitted. */
  hourCycle?: MaybeRefOrGetter<HourCycle>;
  /** Per-segment increment step (`{ year?, month?, day?, hour?, minute?, second? }`). */
  step?: MaybeRefOrGetter<DateStep | undefined>;
  /** Hide time-zone suffix in time-granular displays. @default false */
  hideTimeZone?: MaybeRefOrGetter<boolean | undefined>;
  onBeforeChange?: (value: Date | undefined, details: ChangeDetails<DatePickerChangeReason>) => void;
  onChange?: (value: Date | undefined, details: ChangeDetails<DatePickerChangeReason>) => void;
  onBeforeOpenChange?: (open: boolean, details: ChangeDetails<DatePickerOpenReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<DatePickerOpenReason>) => void;
  onBeforePlaceholderChange?: (value: Date, details: ChangeDetails<CalendarPageReason>) => void;
  onPlaceholderChange?: (value: Date, details: ChangeDetails<CalendarPageReason>) => void;
}

/**
 * Single-date & datetime picker composing `usePopper`, `useCalendar`, a
 * segmented spinbutton or plain text field, and native `<form>` submission /
 * constraint validation (`required`, `minValue`, `maxValue`, `form.reset()`).
 */
export function useDatePicker(options: UseDatePickerOptions = {}) {
  const element = useElement<HTMLElement>();
  const hiddenInputElement = useElement<HTMLInputElement>();
  const validationInputElement = useElement<HTMLInputElement>();
  const popper = usePopper();
  const adapter = useDateAdapter(() => toValue(options.dateAdapter));

  const granularity = computed<Granularity>(() => toValue(options.granularity) ?? 'day');
  const hasTime = computed<boolean>(() => hasTimeGranularity(granularity.value));
  const hourCycle = computed<HourCycle>(() => toValue(options.hourCycle));
  const step = computed<DateStep | undefined>(() => toValue(options.step));
  const hideTimeZone = computed<boolean>(() => toValue(options.hideTimeZone) === true);
  const modal = computed<boolean>(() => toValue(options.modal) === true);
  const closeOnSelect = computed<boolean>(() => toValue(options.closeOnSelect) !== false);
  const preventDeselect = computed<boolean>(() => toValue(options.preventDeselect) === true);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const isReadonly = computed<boolean>(() => toValue(options.readonly) === true);
  const required = computed<boolean>(() => toValue(options.required) === true);
  const name = computed<string | undefined>(() => toValue(options.name));
  const form = computed<string | undefined>(() => toValue(options.form));

  const openModel = useControllable<boolean, DatePickerOpenReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onBeforeChange: options.onBeforeOpenChange,
    onChange: options.onOpenChange,
  });

  const model = useControllable<Date | undefined, DatePickerChangeReason>({
    value: options.modelValue,
    defaultValue: options.defaultValue,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  // Sync external controlled clear (`modelValue` transitioning from Date -> undefined).
  watch(
    () => toValue(options.modelValue),
    (next, prev) => {
      if (prev !== undefined && next === undefined && model.value.value !== undefined)
        model.set(undefined, { reason: 'clear', source: 'api' });
    },
    { flush: 'sync' },
  );

  const open = openModel.value;
  const modelValue = computed(() => model.value.value);

  function setOpen(next: boolean, details?: ChangeInit<DatePickerOpenReason>): boolean {
    if (disabled.value && next)
      return false;
    return openModel.set(next, details);
  }

  function toggleOpen(details?: ChangeInit<DatePickerOpenReason>): boolean {
    return setOpen(!open.value, details);
  }

  const presences = shallowReactive(new Set<() => boolean>());
  const rendered = computed<boolean>(() => open.value || [...presences].some(fn => fn()));

  function registerPresence(present: () => boolean): () => void {
    presences.add(present);
    return () => presences.delete(present);
  }

  const anchors = shallowRef(0);
  const hasCustomAnchor = computed<boolean>(() => anchors.value > 0);

  function registerAnchor(): () => void {
    anchors.value++;
    let active = true;
    return () => {
      if (active) {
        active = false;
        anchors.value--;
      }
    };
  }

  const triggerId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-trigger`;
  }, 'date-picker-trigger');
  const contentId = useId(() => {
    const base = toValue(options.id);
    return base === undefined ? undefined : `${base}-content`;
  }, 'date-picker-content');
  const generatedFieldId = useId(undefined, 'date-picker-field');
  const fieldId = computed<string>(() => toValue(options.id) ?? generatedFieldId.value);

  const triggerElement = shallowRef<HTMLElement | null>(null);
  const contentElement = shallowRef<HTMLElement | null>(null);
  const fieldElement = shallowRef<HTMLElement | null>(null);

  const calendar = useCalendar({
    ...options,
    agent: false,
    hostElement: () => contentElement.value ?? element.el.value,
    multiple: false,
    keepTimeOnSelect: hasTime,
    modelValue: () => modelValue.value,
    onChange: (val, details) => {
      const d = Array.isArray(val) ? val[0] : val;
      commitDate(d, {
        source: details.source,
        reason: d === undefined ? 'deselect' : 'select',
        event: details.event,
        keepTime: true,
        alreadyProcessedDeselect: true,
      });
    },
  });

  function commitDate(
    date: Date | undefined,
    init: {
      source?: ChangeSource;
      reason?: DatePickerChangeReason;
      event?: Event;
      keepTime?: boolean;
      alreadyProcessedDeselect?: boolean;
    } = {},
  ): void {
    if (isReadonly.value || disabled.value)
      return;
    const source = init.source ?? 'api';
    const event = init.event;

    if (!date) {
      model.set(undefined, { reason: init.reason ?? 'clear', source, event });
      return;
    }
    if (calendar.isDateDisabled(date) || calendar.isDateUnavailable(date))
      return;

    let next = date;
    const current = modelValue.value;
    if (init.keepTime && hasTime.value && current) {
      const dayParts = adapter.value.getParts(date);
      const timeParts = adapter.value.getParts(current);
      next = adapter.value.fromParts({
        year: dayParts.year,
        month: dayParts.month,
        day: dayParts.day,
        hour: timeParts.hour,
        minute: timeParts.minute,
        second: timeParts.second,
      });
    }
    else if (!hasTime.value) {
      next = adapter.value.toDateOnly(next);
    }
    else {
      next = adapter.value.clone(next);
    }

    if (
      !init.alreadyProcessedDeselect
      && !preventDeselect.value
      && current
      && (hasTime.value ? adapter.value.compare(current, next) === 0 : adapter.value.isSameDay(current, next))
    ) {
      model.set(undefined, { reason: 'deselect', source, event });
      return;
    }

    const changed = model.set(next, { reason: init.reason ?? 'select', source, event });
    const readyToClose = init.reason !== 'field' || adapter.value.getParts(next).year >= 100;
    if (changed !== false && readyToClose && closeOnSelect.value && open.value)
      setOpen(false, { reason: 'select', source, event });
  }

  function onDateChange(date: Date | undefined, opts?: { keepTime?: boolean }): void {
    commitDate(date, { source: 'user', reason: 'field', keepTime: opts?.keepTime });
  }

  function toNativeInputValue(d: Date | undefined): string {
    if (!d)
      return '';
    const pad = (n: number, len = 2) => String(n).padStart(len, '0');
    const p = adapter.value.getParts(d);
    const datePart = `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`;
    if (!hasTime.value)
      return datePart;
    const timePart = granularity.value === 'second'
      ? `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`
      : `${pad(p.hour)}:${pad(p.minute)}`;
    return `${datePart}T${timePart}`;
  }

  const hiddenValue = computed<string>(() => {
    const val = modelValue.value;
    if (!val)
      return '';
    const fmt = toValue(options.valueFormat);
    if (typeof fmt === 'function')
      return fmt(val);
    return hasTime.value ? adapter.value.toISO(val) : adapter.value.toIsoDate(val);
  });

  const nativeInputType = computed<'date' | 'datetime-local'>(() =>
    hasTime.value ? 'datetime-local' : 'date');
  const nativeValue = computed<string>(() => toNativeInputValue(modelValue.value));
  const nativeMin = computed<string | undefined>(() =>
    calendar.minValue.value ? toNativeInputValue(calendar.minValue.value) : undefined);
  const nativeMax = computed<string | undefined>(() =>
    calendar.maxValue.value ? toNativeInputValue(calendar.maxValue.value) : undefined);
  const hasValidationInput = computed<boolean>(() =>
    Boolean(required.value || calendar.minValue.value || calendar.maxValue.value));

  // Dispatch bubbling input/change events on programmatic value changes for form listeners.
  watch(
    () => (name.value ? hiddenValue.value : ''),
    (val, prev) => {
      const el = hiddenInputElement.el.value;
      if (!el || val === prev)
        return;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { flush: 'post' },
  );

  // Native <form> reset handling
  watch(
    () => (name.value || form.value || hasValidationInput.value || options.defaultValue !== undefined)
      ? ([element.el.value, form.value] as const)
      : null,
    (state, _prev, onCleanup) => {
      if (!state || !state[0])
        return;
      const [el, formId] = state;
      const doc = el.ownerDocument ?? globalThis.document;
      const formEl = formId
        ? (doc?.getElementById(formId) as HTMLFormElement | null)
        : el.closest('form');
      if (!formEl)
        return;
      const onReset = () => {
        model.set(options.defaultValue, { reason: 'reset', source: 'user' });
        queueMicrotask(() => {
          if (hiddenInputElement.el.value)
            hiddenInputElement.el.value.value = hiddenValue.value;
          if (validationInputElement.el.value)
            validationInputElement.el.value.value = nativeValue.value;
        });
      };
      formEl.addEventListener('reset', onReset);
      onCleanup(() => formEl.removeEventListener('reset', onReset));
    },
    { immediate: true, flush: 'post' },
  );

  function focusFirstControl(): void {
    if (disabled.value || isReadonly.value)
      return;
    const rootEl = element.el.value;
    const seg = rootEl?.querySelector<HTMLElement>('[data-primitives-date-picker-segment]:not([data-readonly])');
    if (seg) {
      seg.focus();
      return;
    }
    if (fieldElement.value) {
      fieldElement.value.focus();
      return;
    }
    triggerElement.value?.focus();
  }

  const root = definePart(() => ({
    'data-primitives-date-picker-root': '',
    'data-state': open.value ? 'open' : 'closed',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': isReadonly.value ? '' : undefined,
    'data-invalid': calendar.isInvalid.value ? '' : undefined,
    dir: calendar.dir.value,
  }), element.setRef);

  const hiddenInput = definePart(() => ({
    type: 'hidden' as const,
    name: name.value,
    form: form.value,
    value: hiddenValue.value,
    disabled: disabled.value ? true : undefined,
    inert: '',
    'aria-hidden': 'true' as const,
    tabindex: -1,
  }), hiddenInputElement.setRef);

  const validationInput = definePart(() => ({
    id: fieldId.value,
    type: nativeInputType.value,
    form: form.value,
    value: nativeValue.value,
    required: required.value ? true : undefined,
    min: nativeMin.value,
    max: nativeMax.value,
    disabled: disabled.value ? true : undefined,
    tabindex: -1,
    'aria-hidden': 'true' as const,
    style: HIDDEN_STYLE,
    onFocus: focusFirstControl,
  }), validationInputElement.setRef);

  useAgentDescriptor({
    kind: 'date-picker',
    element: () => fieldElement.value ?? triggerElement.value ?? element.el.value,
    owns: () => [element.el.value, contentElement.value].filter((el): el is HTMLElement => el !== null),
    disabled: () => disabled.value,
    state: () => ({
      value: modelValue.value ? toNativeInputValue(modelValue.value) : null,
      open: open.value,
      granularity: granularity.value,
      readonly: isReadonly.value,
      invalid: calendar.isInvalid.value,
    }),
    actions: {
      setOpen: (next: boolean) => {
        if (!disabled.value)
          setOpen(next, { reason: 'press', source: 'agent' });
      },
      setValue: (iso: string | null) => {
        if (disabled.value || isReadonly.value)
          return;
        if (iso === null || iso === '') {
          commitDate(undefined, { source: 'agent', reason: 'clear' });
          return;
        }
        const parsed = (!hasTime.value ? parseIsoDate(iso) : null) ?? adapter.value.parse(iso);
        if (parsed)
          commitDate(parsed, { source: 'agent', reason: 'select' });
      },
      clear: () => {
        if (!disabled.value && !isReadonly.value)
          commitDate(undefined, { source: 'agent', reason: 'clear' });
      },
    },
  });

  return {
    dateAdapter: adapter,
    popper,
    calendar,
    open,
    rendered,
    modal,
    name,
    form,
    required,
    closeOnSelect,
    preventDeselect,
    granularity,
    hasTime,
    hourCycle,
    step,
    hideTimeZone,
    modelValue,
    placeholder: calendar.placeholder,
    locale: calendar.locale,
    dir: calendar.dir,
    disabled,
    readonly: isReadonly,
    isInvalid: calendar.isInvalid,
    minValue: calendar.minValue,
    maxValue: calendar.maxValue,
    triggerId,
    contentId,
    fieldId,
    hasCustomAnchor,
    hasValidationInput,
    hiddenValue,
    element: element.el,
    triggerElement: triggerElement as ShallowRef<HTMLElement | null>,
    contentElement: contentElement as ShallowRef<HTMLElement | null>,
    fieldElement: fieldElement as ShallowRef<HTMLElement | null>,
    setOpen,
    toggleOpen,
    commitDate,
    onDateChange,
    onPlaceholderChange: (d: Date) => calendar.setPlaceholder(d, 'programmatic', 'api'),
    onOpenChange: (v: boolean) => { setOpen(v, { reason: 'programmatic', source: 'api' }); },
    onOpenToggle: () => { toggleOpen({ reason: 'press', source: 'user' }); },
    registerPresence,
    registerAnchor,
    focusFirstControl,
    parts: {
      root,
      hiddenInput,
      validationInput,
    },
  };
}

export type UseDatePickerReturn = ReturnType<typeof useDatePicker>;

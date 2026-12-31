import type { ChangeDetails, ChangeSource, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { DateAdapter, Direction } from '../../../utilities/config-provider';
import type { CalendarMonth, WeekDayFormat } from './utils';
import { toArray } from '@robonen/stdlib';
import { useControllable, useKeymap } from '@robonen/vue';
import { computed, nextTick, onMounted, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/hiddenStyle';
import { definePart, useElement } from '../../../core/parts';
import { useDateAdapter, useDirection, useLocale } from '../../../utilities/config-provider';
import { formatDayNumber, parseIsoDate } from './utils';

export type CalendarChangeReason = 'select' | 'deselect' | 'clear' | 'programmatic';
export type CalendarPageReason = 'next' | 'prev' | 'nextYear' | 'prevYear' | 'focus' | 'select' | 'programmatic';

export type CalendarKeyAction =
  | 'right'
  | 'left'
  | 'up'
  | 'down'
  | 'startOfWeek'
  | 'endOfWeek'
  | 'prevMonth'
  | 'nextMonth'
  | 'prevYear'
  | 'nextYear'
  | 'select';

const DEFAULT_CALENDAR_KEYMAP: Record<string, CalendarKeyAction> = {
  ArrowRight: 'right',
  ArrowLeft: 'left',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'startOfWeek',
  End: 'endOfWeek',
  PageUp: 'prevMonth',
  'Shift+PageUp': 'prevYear',
  PageDown: 'nextMonth',
  'Shift+PageDown': 'nextYear',
  Enter: 'select',
  ' ': 'select',
};

export interface CalendarCellTriggerSlotProps {
  dayValue: string;
  disabled: boolean;
  selected: boolean;
  today: boolean;
  outsideView: boolean;
  outsideVisibleView: boolean;
  unavailable: boolean;
}

export interface UseCalendarOptions {
  /** Controlled selected date (`Date | undefined`) or dates (`Date[]` when `multiple`). */
  modelValue?: MaybeRefOrGetter<Date | Date[] | undefined>;
  /** Initial uncontrolled selected date(s). */
  defaultValue?: Date | Date[];
  /** Controlled visible-month anchor (`v-model:placeholder`). */
  placeholder?: MaybeRefOrGetter<Date | undefined>;
  /** Initial uncontrolled visible-month anchor. */
  defaultPlaceholder?: Date;
  /** Minimum selectable date. */
  minValue?: MaybeRefOrGetter<Date | undefined>;
  /** Maximum selectable date. */
  maxValue?: MaybeRefOrGetter<Date | undefined>;
  /** Predicate marking a date as unavailable (not selectable). */
  isDateUnavailable?: (date: Date) => boolean;
  /** Predicate marking a date as disabled. */
  isDateDisabled?: (date: Date) => boolean;
  /** Prev/Next navigate by `numberOfMonths` instead of 1 month. @default false */
  pagedNavigation?: MaybeRefOrGetter<boolean | undefined>;
  /** First day of week (`0 = Sun … 6 = Sat`); defaults to locale's first day. */
  weekStartsOn?: MaybeRefOrGetter<0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined>;
  /** Width of localized weekday names. @default 'short' */
  weekdayFormat?: MaybeRefOrGetter<WeekDayFormat | undefined>;
  /** Always render 6 weeks per month. @default true */
  fixedWeeks?: MaybeRefOrGetter<boolean | undefined>;
  /** Number of months displayed simultaneously. @default 1 */
  numberOfMonths?: MaybeRefOrGetter<number | undefined>;
  /** Disable the whole calendar. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Make the calendar read-only. @default false */
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** Auto-focus the active day cell on mount. @default false */
  initialFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Locale for `Intl` formatting (inherits from `ConfigProvider`, fallback `'en'`). */
  locale?: MaybeRefOrGetter<string | undefined>;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Custom next-page stepper function. */
  nextPage?: (placeholder: Date) => Date;
  /** Custom previous-page stepper function. */
  prevPage?: (placeholder: Date) => Date;
  /** Calendar accessible label prefix. @default 'Calendar' */
  calendarLabel?: MaybeRefOrGetter<string | undefined>;
  /** Allow selecting multiple dates (`modelValue` becomes `Date[]`). @default false */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** Prevent deselecting an already-selected date on re-click. @default false */
  preventDeselect?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable adjacent-month padding days outside each grid's month. @default false */
  disableDaysOutsideCurrentView?: MaybeRefOrGetter<boolean | undefined>;
  /** Preserve existing time-of-day when picking a day (used by time-granular `DatePicker`). @default false */
  keepTimeOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Pluggable `DateAdapter` overriding `ConfigProvider`. */
  dateAdapter?: MaybeRefOrGetter<DateAdapter<Date> | undefined>;
  /** Custom keyboard mapping overriding APG calendar grid defaults. */
  keymap?: MaybeRefOrGetter<KeymapOverrides<CalendarKeyAction> | undefined>;
  /** Register an agent descriptor (`false` when embedded inside `useDatePicker`). @default true */
  agent?: boolean;
  /** Override DOM root container queried for day cell focus (used by portaled `DatePickerContent`). */
  hostElement?: () => HTMLElement | null;
  onBeforeChange?: (value: Date | Date[] | undefined, details: ChangeDetails<CalendarChangeReason>) => void;
  onChange?: (value: Date | Date[] | undefined, details: ChangeDetails<CalendarChangeReason>) => void;
  onBeforePlaceholderChange?: (value: Date, details: ChangeDetails<CalendarPageReason>) => void;
  onPlaceholderChange?: (value: Date, details: ChangeDetails<CalendarPageReason>) => void;
}

function lastSelected(v: Date | Date[] | undefined): Date | undefined {
  if (Array.isArray(v))
    return v.at(-1);
  return v;
}

/**
 * Headless single- and multiple-date calendar on native `Date` + `Intl` (behind
 * `DateAdapter`): manages `modelValue` and `placeholder` via `useControllable`,
 * builds localized `grid` months (`fixedWeeks`, `numberOfMonths`, locale-derived
 * `weekStartsOn`), drives single-tabstop roving focus skipping disabled days,
 * and exposes an agent bridge descriptor.
 */
export function useCalendar(options: UseCalendarOptions = {}) {
  const element = useElement<HTMLElement>();
  const adapter = useDateAdapter(() => toValue(options.dateAdapter));
  const locale = useLocale(() => toValue(options.locale));
  const dir = useDirection(() => toValue(options.dir));

  const multiple = computed<boolean>(() => {
    const raw = toValue(options.multiple);
    return raw === true || (raw as unknown) === '';
  });
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const isReadonly = computed<boolean>(() => toValue(options.readonly) === true);
  const pagedNavigation = computed<boolean>(() => toValue(options.pagedNavigation) === true);
  const fixedWeeks = computed<boolean>(() => toValue(options.fixedWeeks) !== false);
  const numberOfMonths = computed<number>(() => Math.max(1, toValue(options.numberOfMonths) ?? 1));
  const weekdayFormat = computed<WeekDayFormat>(() => toValue(options.weekdayFormat) ?? 'short');
  const preventDeselect = computed<boolean>(() => toValue(options.preventDeselect) === true);
  const disableDaysOutsideCurrentView = computed<boolean>(() =>
    toValue(options.disableDaysOutsideCurrentView) === true);
  const keepTimeOnSelect = computed<boolean>(() => toValue(options.keepTimeOnSelect) === true);
  const calendarLabel = computed<string>(() => toValue(options.calendarLabel) ?? 'Calendar');
  const minValue = computed<Date | undefined>(() => toValue(options.minValue));
  const maxValue = computed<Date | undefined>(() => toValue(options.maxValue));

  const weekStartsOn = computed<0 | 1 | 2 | 3 | 4 | 5 | 6>(() =>
    toValue(options.weekStartsOn) ?? adapter.value.getLocaleWeekStartsOn(locale.value));

  const { resolve: resolveKey } = useKeymap(DEFAULT_CALENDAR_KEYMAP, () => toValue(options.keymap));

  const model = useControllable<Date | Date[] | undefined, CalendarChangeReason>({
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

  const initialSeed = options.defaultPlaceholder
    ?? lastSelected(toValue(options.modelValue) ?? options.defaultValue)
    ?? adapter.value.now();

  const placeholderModel = useControllable<Date, CalendarPageReason>({
    value: options.placeholder,
    defaultValue: adapter.value.toDateOnly(initialSeed),
    onBeforeChange: options.onBeforePlaceholderChange,
    onChange: options.onPlaceholderChange,
  });

  const modelValue = computed(() => model.value.value);
  const placeholder = computed(() => placeholderModel.value.value);
  const focusedDate = shallowRef<Date | undefined>(undefined);

  // Key grid rebuilds strictly on visible year-month so same-month focus moves
  // (`setPlaceholder(day, 'focus')`) never rebuild all 42–84 day cells.
  const gridMonthKey = computed<string>(() => {
    const p = adapter.value.getParts(placeholder.value);
    return `${p.year}-${p.month}`;
  });

  const grid = computed<CalendarMonth[]>(() => {
    const [y, m] = gridMonthKey.value.split('-');
    return adapter.value.createMonths({
      date: adapter.value.fromParts({ year: Number(y), month: Number(m), day: 1, hour: 0, minute: 0, second: 0 }),
      numberOfMonths: numberOfMonths.value,
      weekStartsOn: weekStartsOn.value,
      fixedWeeks: fixedWeeks.value,
    });
  });

  const weekDays = computed<string[]>(() =>
    adapter.value.getWeekdayLabels(weekStartsOn.value, locale.value, weekdayFormat.value));

  const headingValue = computed<string>(() => {
    const months = grid.value;
    if (!months.length)
      return '';
    if (months.length === 1)
      return adapter.value.formatMonthYear(months[0]!.value, locale.value);
    const first = adapter.value.formatMonthYear(months[0]!.value, locale.value);
    const last = adapter.value.formatMonthYear(months.at(-1)!.value, locale.value);
    return `${first} - ${last}`;
  });

  const fullCalendarLabel = computed<string>(() => `${calendarLabel.value}, ${headingValue.value}`);

  function isDateDisabled(date: Date): boolean {
    if (disabled.value)
      return true;
    if (options.isDateDisabled?.(date))
      return true;
    const min = minValue.value;
    if (min && adapter.value.isBefore(date, min))
      return true;
    const max = maxValue.value;
    if (max && adapter.value.isAfter(date, max))
      return true;
    return false;
  }

  function isDateUnavailable(date: Date): boolean {
    return adapter.value.isDateUnavailable(date, options.isDateUnavailable, minValue.value, maxValue.value);
  }

  function isDateSelected(date: Date): boolean {
    const v = modelValue.value;
    if (Array.isArray(v))
      return v.some(d => adapter.value.isSameDay(d, date));
    return v ? adapter.value.isSameDay(v, date) : false;
  }

  function isOutsideVisibleView(date: Date): boolean {
    return !grid.value.some(m => adapter.value.isSameMonth(m.value, date));
  }

  const isInvalid = computed<boolean>(() => {
    const v = modelValue.value;
    if (Array.isArray(v))
      return v.length > 0 && v.some(d => isDateDisabled(d) || isDateUnavailable(d));
    if (!v)
      return false;
    return isDateDisabled(v) || isDateUnavailable(v);
  });

  const hasSelectedDate = computed<boolean>(() => {
    const v = modelValue.value;
    return Array.isArray(v) ? v.length > 0 : Boolean(v);
  });

  const firstFocusableDate = computed<Date | undefined>(() =>
    adapter.value.findFirstFocusableDate(grid.value, isDateDisabled, isDateUnavailable));

  function setPlaceholder(date: Date, reason: CalendarPageReason = 'programmatic', source: ChangeSource = 'api'): void {
    const clamped = adapter.value.clamp(date, minValue.value, maxValue.value);
    if (!adapter.value.isSameDay(clamped, placeholder.value))
      placeholderModel.set(clamped, { reason, source });
  }

  function setDate(
    date: Date | undefined,
    init: { source?: ChangeSource; event?: Event; keepTime?: boolean } = {},
  ): void {
    if (isReadonly.value || disabled.value)
      return;
    const source = init.source ?? 'api';
    const event = init.event;

    if (date && (isDateDisabled(date) || isDateUnavailable(date)))
      return;

    if (!multiple.value) {
      if (!date) {
        model.set(undefined, { reason: 'clear', source, event });
        return;
      }
      const existing = !Array.isArray(modelValue.value) ? modelValue.value : undefined;
      if (!preventDeselect.value && existing && adapter.value.isSameDay(existing, date)) {
        setPlaceholder(date, 'select', source);
        model.set(undefined, { reason: 'deselect', source, event });
        return;
      }

      let normalized = adapter.value.toDateOnly(date);
      if ((init.keepTime || keepTimeOnSelect.value) && existing) {
        const dayParts = adapter.value.getParts(date);
        const timeParts = adapter.value.getParts(existing);
        normalized = adapter.value.fromParts({
          year: dayParts.year,
          month: dayParts.month,
          day: dayParts.day,
          hour: timeParts.hour,
          minute: timeParts.minute,
          second: timeParts.second,
        });
      }
      else if (init.keepTime) {
        normalized = adapter.value.clone(date);
      }

      model.set(normalized, { reason: 'select', source, event });
      return;
    }

    const current = toArray(modelValue.value);
    if (!date) {
      model.set([], { reason: 'clear', source, event });
      return;
    }
    const normalized = adapter.value.toDateOnly(date);
    const idx = current.findIndex(d => adapter.value.isSameDay(d, normalized));
    if (idx === -1) {
      model.set([...current, normalized], { reason: 'select', source, event });
      return;
    }
    if (preventDeselect.value)
      return;
    const next = current.filter((_, i) => i !== idx);
    model.set(next.length ? next : undefined, { reason: 'deselect', source, event });
  }

  function clear(source: ChangeSource = 'api'): void {
    if (isReadonly.value || disabled.value)
      return;
    model.set(undefined, { reason: 'clear', source });
  }

  function pageStep(): number {
    return pagedNavigation.value ? numberOfMonths.value : 1;
  }

  function nextPage(fn?: (p: Date) => Date, source: ChangeSource = 'api'): void {
    if (disabled.value)
      return;
    const fnToUse = fn ?? options.nextPage;
    const next = fnToUse
      ? adapter.value.toDateOnly(fnToUse(placeholder.value))
      : adapter.value.addMonths(placeholder.value, pageStep());
    placeholderModel.set(next, { reason: 'next', source });
  }

  function prevPage(fn?: (p: Date) => Date, source: ChangeSource = 'api'): void {
    if (disabled.value)
      return;
    const fnToUse = fn ?? options.prevPage;
    const prev = fnToUse
      ? adapter.value.toDateOnly(fnToUse(placeholder.value))
      : adapter.value.addMonths(placeholder.value, -pageStep());
    placeholderModel.set(prev, { reason: 'prev', source });
  }

  function nextYear(source: ChangeSource = 'api'): void {
    if (disabled.value)
      return;
    placeholderModel.set(adapter.value.addYears(placeholder.value, 1), { reason: 'nextYear', source });
  }

  function prevYear(source: ChangeSource = 'api'): void {
    if (disabled.value)
      return;
    placeholderModel.set(adapter.value.addYears(placeholder.value, -1), { reason: 'prevYear', source });
  }

  function isNextButtonDisabled(fn?: (p: Date) => Date): boolean {
    if (disabled.value)
      return true;
    const max = maxValue.value;
    if (!max)
      return false;
    const lastMonth = grid.value.at(-1)?.value;
    if (!lastMonth)
      return false;
    const fnToUse = fn ?? options.nextPage;
    const probe = fnToUse
      ? adapter.value.toDateOnly(fnToUse(placeholder.value))
      : adapter.value.addMonths(lastMonth, 1);
    return adapter.value.isAfter(probe, max);
  }

  function isPrevButtonDisabled(fn?: (p: Date) => Date): boolean {
    if (disabled.value)
      return true;
    const min = minValue.value;
    if (!min)
      return false;
    const firstMonth = grid.value[0]?.value;
    if (!firstMonth)
      return false;
    const fnToUse = fn ?? options.prevPage;
    const probe = fnToUse
      ? adapter.value.toDateOnly(fnToUse(placeholder.value))
      : adapter.value.addMonths(firstMonth, -1);
    return adapter.value.isBefore(probe, min);
  }

  watch(modelValue, (v) => {
    const last = lastSelected(v);
    if (last && isOutsideVisibleView(last))
      placeholderModel.set(adapter.value.toDateOnly(last), { reason: 'select', source: 'api' });
  });

  function resolveHost(): HTMLElement | null {
    return options.hostElement?.() ?? element.el.value;
  }

  function focusInitialCell(): void {
    const rootEl = resolveHost();
    if (!rootEl)
      return;
    const target = rootEl.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger][data-selected]:not([data-disabled])')
      ?? rootEl.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger][data-today]:not([data-outside-view]):not([data-disabled])')
      ?? rootEl.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger]:not([data-outside-view]):not([data-disabled])');
    target?.focus();
  }

  onMounted(() => {
    if (toValue(options.initialFocus) === true)
      focusInitialCell();
  });

  function cellFor(target: Date): HTMLElement | null {
    const rootEl = resolveHost();
    if (!rootEl)
      return null;
    return rootEl.querySelector<HTMLElement>(
      `[data-primitives-calendar-cell-trigger][data-value="${adapter.value.toIsoDate(target)}"]:not([data-outside-view])`,
    );
  }

  function shiftFocus(initialTarget: Date, step?: number): void {
    let target = initialTarget;
    const min = minValue.value;
    const max = maxValue.value;

    if (step) {
      let hops = 0;
      while (hops < 366) {
        if (min && adapter.value.isBefore(target, min))
          return;
        if (max && adapter.value.isAfter(target, max))
          return;
        if (!isDateDisabled(target))
          break;
        target = adapter.value.addDays(target, step);
        hops++;
      }
      if (hops >= 366 || isDateDisabled(target))
        return;
    }
    else {
      if (min && adapter.value.isBefore(target, min))
        return;
      if (max && adapter.value.isAfter(target, max))
        return;
    }

    const inViewCell = cellFor(target);
    if (inViewCell && !inViewCell.hasAttribute('data-disabled')) {
      focusedDate.value = target;
      if (adapter.value.isSameMonth(target, placeholder.value))
        setPlaceholder(target, 'focus', 'user');
      inViewCell.focus();
      return;
    }

    // Crossed visible range — page or jump placeholder to bring `target` into view.
    focusedDate.value = target;
    if (adapter.value.isAfter(target, placeholder.value)) {
      if (isNextButtonDisabled())
        return;
      nextPage(undefined, 'user');
      if (isOutsideVisibleView(target))
        placeholderModel.set(adapter.value.startOfMonth(target), { reason: 'focus', source: 'user' });
    }
    else {
      if (isPrevButtonDisabled())
        return;
      prevPage(undefined, 'user');
      if (isOutsideVisibleView(target))
        placeholderModel.set(adapter.value.startOfMonth(target), { reason: 'focus', source: 'user' });
    }

    void nextTick(() => {
      const el = cellFor(target);
      el?.focus();
    });
  }

  function selectionInMonth(month: Date): Date | undefined {
    const v = modelValue.value;
    if (Array.isArray(v))
      return v.find(d => adapter.value.isSameMonth(d, month));
    return v && adapter.value.isSameMonth(v, month) ? v : undefined;
  }

  function isCellFocused(day: Date, month: Date): boolean {
    const outside = !adapter.value.isSameMonth(day, month);
    const cellDisabled = isDateDisabled(day) || (disableDaysOutsideCurrentView.value && outside);
    if (outside || cellDisabled)
      return false;
    const focused = focusedDate.value;
    if (focused && !isOutsideVisibleView(focused) && !isDateDisabled(focused))
      return adapter.value.isSameDay(day, focused);
    const selected = selectionInMonth(month);
    if (selected && !isDateDisabled(selected))
      return adapter.value.isSameDay(day, selected);
    const today = adapter.value.now();
    if (adapter.value.isSameMonth(today, month) && !isDateDisabled(today) && !isDateUnavailable(today))
      return adapter.value.isSameDay(day, today);
    const first = firstFocusableDate.value;
    return first ? adapter.value.isSameDay(day, first) : false;
  }

  function getCellMeta(day: Date, month: Date) {
    const a = adapter.value;
    const outsideView = !a.isSameMonth(day, month);
    const cellDisabled = isDateDisabled(day) || (disableDaysOutsideCurrentView.value && outsideView);
    const unavailable = isDateUnavailable(day);
    const today = a.isSameDay(day, a.now());
    const outsideVisibleView = isOutsideVisibleView(day);
    return {
      iso: a.toIsoDate(day),
      dayValue: formatDayNumber(a.getParts(day).day, locale.value),
      ariaLabel: a.formatFullDate(day, locale.value),
      disabled: cellDisabled,
      unavailable,
      today,
      outsideView,
      outsideVisibleView,
    };
  }

  function getDaySlotProps(day: Date, month: Date): CalendarCellTriggerSlotProps {
    const outsideView = !adapter.value.isSameMonth(day, month);
    const cellDisabled = isDateDisabled(day) || (disableDaysOutsideCurrentView.value && outsideView);
    return {
      dayValue: formatDayNumber(adapter.value.getParts(day).day, locale.value),
      disabled: cellDisabled,
      selected: isDateSelected(day),
      today: adapter.value.isSameDay(day, adapter.value.now()),
      outsideView,
      outsideVisibleView: isOutsideVisibleView(day),
      unavailable: isDateUnavailable(day),
    };
  }

  function getCellProps(date: Date, month: Date) {
    const outsideView = !adapter.value.isSameMonth(date, month);
    const cellDisabled = isDateDisabled(date) || (disableDaysOutsideCurrentView.value && outsideView);
    const unavailable = isDateUnavailable(date);
    const selected = isDateSelected(date);
    const today = adapter.value.isSameDay(date, adapter.value.now());
    const outsideVisible = isOutsideVisibleView(date);

    return {
      role: 'gridcell' as const,
      'aria-selected': selected ? true : undefined,
      'aria-disabled': (cellDisabled || unavailable) ? true : undefined,
      'data-primitives-calendar-cell': '',
      'data-selected': selected ? '' : undefined,
      'data-disabled': cellDisabled ? '' : undefined,
      'data-unavailable': unavailable ? '' : undefined,
      'data-outside-view': outsideView ? '' : undefined,
      'data-outside-visible-view': outsideVisible ? '' : undefined,
      'data-today': today ? '' : undefined,
    };
  }

  function handleCellKeyDown(event: KeyboardEvent, day: Date, month: Date): void {
    if (event.defaultPrevented)
      return;
    const outsideView = !adapter.value.isSameMonth(day, month);
    const cellDisabled = isDateDisabled(day) || (disableDaysOutsideCurrentView.value && outsideView);
    if (cellDisabled)
      return;

    const action = resolveKey(event);
    if (!action)
      return;

    const rtlSign = dir.value === 'rtl' ? -1 : 1;
    event.preventDefault();

    switch (action) {
      case 'right':
        shiftFocus(adapter.value.addDays(day, rtlSign), rtlSign);
        break;
      case 'left':
        shiftFocus(adapter.value.addDays(day, -rtlSign), -rtlSign);
        break;
      case 'up':
        shiftFocus(adapter.value.addDays(day, -7), -7);
        break;
      case 'down':
        shiftFocus(adapter.value.addDays(day, 7), 7);
        break;
      case 'startOfWeek': {
        const dow = adapter.value.getDay(day);
        const offset = (dow - weekStartsOn.value + 7) % 7;
        shiftFocus(adapter.value.addDays(day, -offset));
        break;
      }
      case 'endOfWeek': {
        const dow = adapter.value.getDay(day);
        const offset = (dow - weekStartsOn.value + 7) % 7;
        shiftFocus(adapter.value.addDays(day, 6 - offset));
        break;
      }
      case 'prevMonth':
        shiftFocus(adapter.value.addMonths(day, -1));
        break;
      case 'nextMonth':
        shiftFocus(adapter.value.addMonths(day, 1));
        break;
      case 'prevYear':
        shiftFocus(adapter.value.addYears(day, -1));
        break;
      case 'nextYear':
        shiftFocus(adapter.value.addYears(day, 1));
        break;
      case 'select':
        if (!isReadonly.value && !isDateUnavailable(day)) {
          setDate(day, { source: 'user', event });
          focusedDate.value = day;
        }
        break;
    }
  }

  function handleCellClick(event: MouseEvent, day: Date, month: Date): void {
    if (event.defaultPrevented || isReadonly.value)
      return;
    const outsideView = !adapter.value.isSameMonth(day, month);
    const cellDisabled = isDateDisabled(day) || (disableDaysOutsideCurrentView.value && outsideView);
    if (cellDisabled || isDateUnavailable(day))
      return;
    setDate(day, { source: 'user', event });
    focusedDate.value = day;
  }

  function getCellTriggerProps(day: Date, month: Date) {
    const slot = getDaySlotProps(day, month);
    const focused = isCellFocused(day, month);
    const tabindex = focused
      ? 0
      : (slot.outsideView || slot.disabled ? undefined : -1);

    return {
      role: 'button' as const,
      'aria-label': adapter.value.formatFullDate(day, locale.value),
      'aria-pressed': slot.selected ? true : undefined,
      'aria-current': slot.today ? ('date' as const) : undefined,
      'aria-disabled': (slot.disabled || slot.unavailable) ? true : undefined,
      tabindex,
      'data-primitives-calendar-cell-trigger': '',
      'data-value': adapter.value.toIsoDate(day),
      'data-selected': slot.selected ? '' : undefined,
      'data-disabled': slot.disabled ? '' : undefined,
      'data-unavailable': slot.unavailable ? '' : undefined,
      'data-outside-view': slot.outsideView ? '' : undefined,
      'data-outside-visible-view': slot.outsideVisibleView ? '' : undefined,
      'data-today': slot.today ? '' : undefined,
      'data-focused': focused ? '' : undefined,
      onClick: (e: MouseEvent) => handleCellClick(e, day, month),
      onFocus: () => { focusedDate.value = day; },
      onKeydown: (e: KeyboardEvent) => handleCellKeyDown(e, day, month),
    };
  }

  function onFocusOut(event: FocusEvent): void {
    const rootEl = resolveHost();
    if (rootEl && !rootEl.contains(event.relatedTarget as Node | null))
      focusedDate.value = undefined;
  }

  const root = definePart(() => ({
    role: 'application' as const,
    'aria-label': fullCalendarLabel.value,
    dir: dir.value,
    'data-primitives-calendar-root': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': isReadonly.value ? '' : undefined,
    'data-invalid': isInvalid.value ? '' : undefined,
    onFocusout: onFocusOut,
  }), element.setRef);

  const srHeadingWrapper = definePart(() => ({
    'data-primitives-calendar-sr-heading': '',
    style: HIDDEN_STYLE,
  }));

  const srHeading = definePart(() => ({
    role: 'heading' as const,
    'aria-level': 2,
  }));

  function parseAgentDate(input: unknown): Date | null {
    if (input instanceof Date)
      return Number.isNaN(input.getTime()) ? null : adapter.value.toDateOnly(input);
    if (typeof input === 'string')
      return parseIsoDate(input) ?? adapter.value.parse(input);
    return null;
  }

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'calendar',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => {
        const v = modelValue.value;
        const serialized = Array.isArray(v)
          ? v.map(d => adapter.value.toIsoDate(d))
          : (v ? adapter.value.toIsoDate(v) : null);
        return {
          value: serialized,
          placeholder: adapter.value.toIsoDate(placeholder.value),
          multiple: multiple.value,
          readonly: isReadonly.value,
        };
      },
      actions: {
        setValue: (input: string | string[] | null) => {
          if (disabled.value || isReadonly.value)
            return;
          if (input === null || input === '') {
            clear('agent');
            return;
          }
          if (multiple.value) {
            const list = toArray(input);
            const dates = list.map(parseAgentDate).filter((d): d is Date => d !== null && !isDateDisabled(d) && !isDateUnavailable(d));
            model.set(dates.length ? dates : undefined, { reason: 'select', source: 'agent' });
          }
          else {
            const raw = Array.isArray(input) ? input[0] : input;
            const d = parseAgentDate(raw);
            if (d && !isDateDisabled(d) && !isDateUnavailable(d))
              model.set(d, { reason: 'select', source: 'agent' });
          }
        },
        nextPage: () => {
          if (!disabled.value && !isNextButtonDisabled())
            nextPage(undefined, 'agent');
        },
        prevPage: () => {
          if (!disabled.value && !isPrevButtonDisabled())
            prevPage(undefined, 'agent');
        },
        nextYear: () => {
          if (!disabled.value)
            nextYear('agent');
        },
        prevYear: () => {
          if (!disabled.value)
            prevYear('agent');
        },
        clear: () => {
          if (!disabled.value && !isReadonly.value)
            clear('agent');
        },
      },
    });
  }

  return {
    dateAdapter: adapter,
    modelValue,
    placeholder,
    locale,
    dir,
    grid,
    weekDays,
    headingValue,
    fullCalendarLabel,
    weekStartsOn,
    weekdayFormat,
    fixedWeeks,
    numberOfMonths,
    disabled,
    readonly: isReadonly,
    pagedNavigation,
    multiple,
    preventDeselect,
    disableDaysOutsideCurrentView,
    minValue,
    maxValue,
    isInvalid,
    hasSelectedDate,
    firstFocusableDate,
    element: element.el,
    parentElement: element.el as Readonly<ShallowRef<HTMLElement | null>>,
    focusedDate: focusedDate as ShallowRef<Date | undefined>,
    isDateDisabled,
    isDateUnavailable,
    isDateSelected,
    isOutsideVisibleView,
    isCellFocused,
    setDate,
    clear,
    setPlaceholder,
    nextPage,
    prevPage,
    nextYear,
    prevYear,
    isNextButtonDisabled,
    isPrevButtonDisabled,
    focusInitialCell,
    handleCellClick,
    handleCellKeyDown,
    getCellMeta,
    getDaySlotProps,
    getCellProps,
    getCellTriggerProps,
    parts: {
      root,
      srHeadingWrapper,
      srHeading,
    },
  };
}

export type UseCalendarReturn = ReturnType<typeof useCalendar>;

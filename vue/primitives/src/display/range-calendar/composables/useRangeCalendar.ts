import type { DateRangeValue } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit, KeymapOverrides } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type { CalendarMonth, WeekDayFormat } from '../../calendar/composables/utils';
import { getLocaleWeekStartsOn, getLocaleWeekdayLabels } from '@robonen/platform/multi';
import {
  addDays,
  addMonths,
  addYears,
  formatIsoDateRange,
  isAfterDay,
  isBeforeDay,
  isSameDay,
  isSameMonth,
  normalizeDateRange,
  parseIsoDateRange,
  startOfMonth,
  startOfWeek,
  toDateOnly,
  toIsoDate,
} from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, nextTick, shallowRef, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/hiddenStyle';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';
import { useDirection, useLocale } from '../../../utilities/config-provider';
import {
  createMonths,
  formatDayNumber,
  formatFullDate,
  formatMonthYear,
} from '../../calendar/composables/utils';

export type RangeCalendarChangeReason = 'select' | 'clear' | 'programmatic';
export type RangeCalendarKeyAction =
  | 'right'
  | 'left'
  | 'up'
  | 'down'
  | 'prevMonth'
  | 'nextMonth'
  | 'prevYear'
  | 'nextYear'
  | 'startOfWeek'
  | 'endOfWeek'
  | 'select'
  | 'cancel';

const DEFAULT_RANGE_CALENDAR_KEYMAP: Record<string, RangeCalendarKeyAction> = {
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
  Escape: 'cancel',
};

export interface UseRangeCalendarOptions {
  modelValue?: MaybeRefOrGetter<DateRangeValue | null | undefined>;
  defaultValue?: DateRangeValue | null;
  placeholder?: MaybeRefOrGetter<Date | undefined>;
  defaultPlaceholder?: Date;
  minValue?: MaybeRefOrGetter<Date | null | undefined>;
  maxValue?: MaybeRefOrGetter<Date | null | undefined>;
  isDateDisabled?: (date: Date) => boolean;
  isDateUnavailable?: (date: Date) => boolean;
  allowNonContiguousRanges?: MaybeRefOrGetter<boolean | undefined>;
  numberOfMonths?: MaybeRefOrGetter<number | undefined>;
  fixedWeeks?: MaybeRefOrGetter<boolean | undefined>;
  weekStartsOn?: MaybeRefOrGetter<0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined>;
  weekdayFormat?: MaybeRefOrGetter<WeekDayFormat | undefined>;
  locale?: MaybeRefOrGetter<string | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  keymap?: MaybeRefOrGetter<KeymapOverrides<RangeCalendarKeyAction> | undefined>;
  /** Set to `false` when embedded inside `useDateRangePicker`. @default true */
  agent?: boolean;
  onBeforeChange?: (value: DateRangeValue, details: ChangeDetails<RangeCalendarChangeReason>) => void;
  onChange?: (value: DateRangeValue, details: ChangeDetails<RangeCalendarChangeReason>) => void;
  onPlaceholderChange?: (date: Date) => void;
}

export function useRangeCalendar(options: UseRangeCalendarOptions = {}) {
  const element = useElement<HTMLElement>();
  const prevEl = useElement<HTMLElement>();
  const nextEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'range-calendar');
  const locale = useLocale(computed(() => toValue(options.locale)));
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const numberOfMonths = computed(() => Math.max(1, Math.trunc(toValue(options.numberOfMonths) ?? 1)));
  const fixedWeeks = computed(() => toValue(options.fixedWeeks) !== false);
  const weekStartsOn = computed(() => toValue(options.weekStartsOn) ?? getLocaleWeekStartsOn(locale.value));
  const weekdayFormat = computed<WeekDayFormat>(() => toValue(options.weekdayFormat) ?? 'short');
  const allowNonContiguous = computed(() => toValue(options.allowNonContiguousRanges) === true);

  const initialDefault = normalizeDateRange(options.defaultValue, true);
  const model = useControllable<DateRangeValue, RangeCalendarChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : normalizeDateRange(v, true);
    }),
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<DateRangeValue>(() => model.value.value);

  const placeholderModel = useControllable<Date, 'programmatic'>({
    value: computed(() => {
      const p = toValue(options.placeholder);
      return p ? toDateOnly(p) : undefined;
    }),
    defaultValue: toDateOnly(options.defaultPlaceholder ?? initialDefault.start ?? new Date(2026, 5, 1)),
    onChange: next => options.onPlaceholderChange?.(next),
  });

  const placeholder = computed<Date>(() => placeholderModel.value.value);
  const focusedDate = shallowRef<Date>(toDateOnly(initialDefault.start ?? placeholder.value));
  const anchorStart = shallowRef<Date | null>(null);
  const hoveredDate = shallowRef<Date | null>(null);
  const liveMessage = shallowRef('');
  const today = toDateOnly(new Date());

  // Key grid rebuilds strictly on visible month (year-month), so same-month
  // placeholder changes never rebuild all 42–84 day cells.
  const gridMonthKey = computed<string>(() => {
    const p = placeholder.value;
    return `${p.getFullYear()}-${p.getMonth()}`;
  });

  const grid = computed<CalendarMonth[]>(() => {
    const [y, m] = gridMonthKey.value.split('-');
    return createMonths({
      date: new Date(Number(y), Number(m), 1),
      numberOfMonths: numberOfMonths.value,
      weekStartsOn: weekStartsOn.value,
      fixedWeeks: fixedWeeks.value,
    });
  });

  const weekDays = computed<string[]>(() =>
    getLocaleWeekdayLabels(weekStartsOn.value, locale.value, weekdayFormat.value));

  const heading = computed<string>(() => {
    const months = grid.value;
    if (months.length <= 1)
      return formatMonthYear(months[0]?.value ?? placeholder.value, locale.value);
    return `${formatMonthYear(months[0]!.value, locale.value)} – ${formatMonthYear(months[months.length - 1]!.value, locale.value)}`;
  });

  const highlightedRange = computed<DateRangeValue | null>(() => {
    if (!anchorStart.value || !hoveredDate.value)
      return null;
    return normalizeDateRange({ start: anchorStart.value, end: hoveredDate.value }, true);
  });

  function isDayDisabled(d: Date): boolean {
    if (disabled.value)
      return true;
    const min = toValue(options.minValue);
    const max = toValue(options.maxValue);
    if (min && isBeforeDay(d, min))
      return true;
    if (max && isAfterDay(d, max))
      return true;
    return options.isDateDisabled?.(d) === true;
  }

  function isDayUnavailable(d: Date): boolean {
    return options.isDateUnavailable?.(d) === true;
  }

  function hasUnavailableInRange(start: Date, end: Date): boolean {
    if (allowNonContiguous.value)
      return false;
    const min = toValue(options.minValue);
    const max = toValue(options.maxValue);
    if (min && isBeforeDay(start, min))
      return true;
    if (max && isAfterDay(end, max))
      return true;
    if (!options.isDateUnavailable && !options.isDateDisabled)
      return false;
    let cur = toDateOnly(start);
    const limit = toDateOnly(end);
    while (!isAfterDay(cur, limit)) {
      if (options.isDateUnavailable?.(cur) || options.isDateDisabled?.(cur))
        return true;
      cur = addDays(cur, 1);
    }
    return false;
  }

  function setValue(next: DateRangeValue | string, init?: ChangeInit<RangeCalendarChangeReason>): boolean {
    const normalized = typeof next === 'string'
      ? parseIsoDateRange(next, true)
      : normalizeDateRange(next, true);
    const accepted = model.set(normalized, init ?? { reason: 'programmatic', source: 'api' });
    if (accepted)
      anchorStart.value = null;
    return accepted;
  }

  function selectDate(date: Date, event?: Event): void {
    if (disabled.value || readonly.value || isDayDisabled(date) || isDayUnavailable(date))
      return;

    const clean = toDateOnly(date);
    focusedDate.value = clean;

    if (!anchorStart.value) {
      const accepted = model.set({ start: clean, end: null }, { reason: 'select', source: 'user', event });
      if (!accepted)
        return;
      anchorStart.value = clean;
      hoveredDate.value = clean;
      liveMessage.value = `Selected start date ${formatFullDate(clean, locale.value)}`;
      return;
    }

    const candidate = normalizeDateRange({ start: anchorStart.value, end: clean }, true);
    if (candidate.start && candidate.end && hasUnavailableInRange(candidate.start, candidate.end)) {
      const accepted = model.set({ start: clean, end: null }, { reason: 'select', source: 'user', event });
      if (accepted)
        anchorStart.value = clean;
      return;
    }

    const accepted = model.set(candidate, { reason: 'select', source: 'user', event });
    if (!accepted)
      return;
    anchorStart.value = null;
    hoveredDate.value = null;
    if (candidate.start && candidate.end)
      liveMessage.value = `Selected range ${formatFullDate(candidate.start, locale.value)} to ${formatFullDate(candidate.end, locale.value)}`;
  }

  function shiftPage(monthsDelta: number): void {
    const nextPlaceholder = addMonths(placeholder.value, monthsDelta);
    placeholderModel.set(nextPlaceholder, { reason: 'programmatic', source: 'user' });
    if (!isSameMonth(focusedDate.value, nextPlaceholder))
      focusedDate.value = startOfMonth(nextPlaceholder);
  }

  function nextPage(): void {
    shiftPage(numberOfMonths.value);
  }

  function prevPage(): void {
    shiftPage(-numberOfMonths.value);
  }

  const { resolve: resolveKey } = useKeymap(DEFAULT_RANGE_CALENDAR_KEYMAP, () => toValue(options.keymap));

  function focusDateCell(target: Date): void {
    const clean = toDateOnly(target);
    focusedDate.value = clean;
    if (!grid.value.some(m => isSameMonth(m.value, clean)))
      placeholderModel.set(startOfMonth(clean), { reason: 'programmatic', source: 'user' });
    void nextTick(() => {
      const iso = toIsoDate(clean);
      const container = element.el.value;
      const cell = container?.querySelector<HTMLElement>(`[data-date="${iso}"]:not([data-outside-view])`)
        ?? container?.querySelector<HTMLElement>(`[data-date="${iso}"]`);
      cell?.focus({ preventScroll: true });
    });
  }

  function onCellKeydown(date: Date, event: KeyboardEvent): void {
    if (disabled.value)
      return;
    const action = resolveKey(event);
    if (!action)
      return;

    event.preventDefault();
    const rtlFlip = dir.value === 'rtl' ? -1 : 1;
    switch (action) {
      case 'right':
        focusDateCell(addDays(date, 1 * rtlFlip));
        break;
      case 'left':
        focusDateCell(addDays(date, -1 * rtlFlip));
        break;
      case 'down':
        focusDateCell(addDays(date, 7));
        break;
      case 'up':
        focusDateCell(addDays(date, -7));
        break;
      case 'startOfWeek':
        focusDateCell(startOfWeek(date, weekStartsOn.value));
        break;
      case 'endOfWeek':
        focusDateCell(addDays(startOfWeek(date, weekStartsOn.value), 6));
        break;
      case 'prevMonth':
        focusDateCell(addMonths(date, -1));
        break;
      case 'nextMonth':
        focusDateCell(addMonths(date, 1));
        break;
      case 'prevYear':
        focusDateCell(addYears(date, -1));
        break;
      case 'nextYear':
        focusDateCell(addYears(date, 1));
        break;
      case 'select':
        selectDate(date, event);
        break;
      case 'cancel':
        anchorStart.value = null;
        hoveredDate.value = null;
        break;
    }
  }

  // Numeric day-timestamp bounds so every cell checks selection/highlight in O(1) without Date allocations.
  const valueBounds = computed<{ start: number | null; end: number | null }>((prev) => {
    const start = value.value.start ? value.value.start.getTime() : null;
    const end = value.value.end ? value.value.end.getTime() : null;
    if (prev && prev.start === start && prev.end === end)
      return prev;
    return { start, end };
  });
  const highlightBounds = computed<{ start: number | null; end: number | null }>((prev) => {
    const start = highlightedRange.value?.start ? highlightedRange.value.start.getTime() : null;
    const end = highlightedRange.value?.end ? highlightedRange.value.end.getTime() : null;
    if (prev && prev.start === start && prev.end === end)
      return prev;
    return { start, end };
  });
  const focusedTime = computed(() => focusedDate.value.getTime());

  function getCellMeta(date: Date, monthValue: Date) {
    const clean = toDateOnly(date);
    return {
      clean,
      time: clean.getTime(),
      iso: toIsoDate(clean),
      label: formatDayNumber(clean.getDate(), locale.value),
      ariaLabel: formatFullDate(clean, locale.value),
      isToday: isSameDay(clean, today),
      outsideView: !isSameMonth(clean, monthValue),
      disabled: isDayDisabled(clean),
      unavailable: isDayUnavailable(clean),
    };
  }

  function getCellState(date: Date, monthValue: Date) {
    const meta = getCellMeta(date, monthValue);
    const t = meta.time;
    const vb = valueBounds.value;
    const hb = highlightBounds.value;
    const isStart = vb.start !== null && t === vb.start;
    const isEnd = vb.end !== null && t === vb.end;
    const isSelected = isStart || isEnd || (vb.start !== null && vb.end !== null && t >= vb.start && t <= vb.end);
    const isHighlightedStart = hb.start !== null && t === hb.start;
    const isHighlightedEnd = hb.end !== null && t === hb.end;
    const isHighlighted = hb.start !== null && hb.end !== null && t >= hb.start && t <= hb.end;
    const isFocused = !meta.outsideView && t === focusedTime.value;
    return {
      iso: meta.iso,
      label: meta.label,
      ariaLabel: meta.ariaLabel,
      isStart,
      isEnd,
      isSelected,
      isHighlighted,
      isHighlightedStart,
      isHighlightedEnd,
      isToday: meta.isToday,
      outsideView: meta.outsideView,
      disabled: meta.disabled,
      unavailable: meta.unavailable,
      isFocused,
    };
  }

  const isPrevNativeButton = useNativeButton(prevEl.el);
  const isNextNativeButton = useNativeButton(nextEl.el);

  function onPrevClick(): void {
    if (!disabled.value)
      prevPage();
  }
  function onNextClick(): void {
    if (!disabled.value)
      nextPage();
  }

  const root = definePart(() => ({
    id: id.value,
    role: 'group' as const,
    'aria-roledescription': 'calendar',
    dir: dir.value,
    'data-range-calendar': '',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
  }), element.setRef);

  const prev = definePart(() => ({
    ...nativeButtonAttrs(isPrevNativeButton.value, disabled.value),
    'aria-label': 'Previous month',
    onClick: onPrevClick,
  }), prevEl.setRef);

  const next = definePart(() => ({
    ...nativeButtonAttrs(isNextNativeButton.value, disabled.value),
    'aria-label': 'Next month',
    onClick: onNextClick,
  }), nextEl.setRef);

  const liveRegion = definePart(() => ({
    'aria-live': 'polite' as const,
    'aria-atomic': 'true' as const,
    style: HIDDEN_STYLE,
  }));

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'range-calendar',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        value: formatIsoDateRange(value.value) || null,
        heading: heading.value,
      }),
      actions: {
        setValue: (raw: unknown) => {
          if (disabled.value || readonly.value)
            return;
          if (typeof raw === 'string')
            setValue(raw, { reason: 'select', source: 'agent' });
          else if (typeof raw === 'object' && raw !== null && ('start' in raw || 'end' in raw))
            setValue(raw as DateRangeValue, { reason: 'select', source: 'agent' });
        },
        nextMonth: () => nextPage(),
        prevMonth: () => prevPage(),
      },
    });
  }

  return {
    id,
    value,
    placeholder,
    grid,
    weekDays,
    heading,
    highlightedRange,
    hoveredDate,
    anchorStart,
    liveMessage,
    locale,
    dir,
    disabled,
    readonly,
    valueBounds,
    highlightBounds,
    focusedTime,
    element: element.el,
    setValue,
    selectDate,
    nextPage,
    prevPage,
    onCellKeydown,
    getCellMeta,
    getCellState,
    parts: {
      root,
      prev,
      next,
      liveRegion,
    },
  };
}

export type UseRangeCalendarReturn = ReturnType<typeof useRangeCalendar>;

export interface UseRangeCalendarCellOptions {
  calendar: UseRangeCalendarReturn;
  date: MaybeRefOrGetter<Date>;
  month: MaybeRefOrGetter<Date>;
}

export function useRangeCalendarCell(options: UseRangeCalendarCellOptions) {
  const { calendar } = options;
  const element = useElement<HTMLElement>();

  // Static/rarely-changing Intl metadata: never recomputes on hover or focus moves.
  const meta = computed((prev) => {
    const next = calendar.getCellMeta(toValue(options.date), toValue(options.month));
    if (
      prev
      && prev.time === next.time
      && prev.iso === next.iso
      && prev.label === next.label
      && prev.ariaLabel === next.ariaLabel
      && prev.isToday === next.isToday
      && prev.outsideView === next.outsideView
      && prev.disabled === next.disabled
      && prev.unavailable === next.unavailable
    ) {
      return prev;
    }
    return next;
  });

  // Lightweight numeric timestamp checks: O(1) on hover/selection/focus changes.
  const isStart = computed(() => {
    const s = calendar.valueBounds.value.start;
    return s !== null && meta.value.time === s;
  });
  const isEnd = computed(() => {
    const e = calendar.valueBounds.value.end;
    return e !== null && meta.value.time === e;
  });
  const isSelected = computed(() => {
    if (isStart.value || isEnd.value)
      return true;
    const vb = calendar.valueBounds.value;
    const t = meta.value.time;
    return vb.start !== null && vb.end !== null && t >= vb.start && t <= vb.end;
  });
  const isHighlightedStart = computed(() => {
    const s = calendar.highlightBounds.value.start;
    return s !== null && meta.value.time === s;
  });
  const isHighlightedEnd = computed(() => {
    const e = calendar.highlightBounds.value.end;
    return e !== null && meta.value.time === e;
  });
  const isHighlighted = computed(() => {
    const hb = calendar.highlightBounds.value;
    const t = meta.value.time;
    return hb.start !== null && hb.end !== null && t >= hb.start && t <= hb.end;
  });
  const isFocused = computed(() => !meta.value.outsideView && meta.value.time === calendar.focusedTime.value);

  const state = computed((prev) => {
    const m = meta.value;
    const start = isStart.value;
    const end = isEnd.value;
    const selected = isSelected.value;
    const highlighted = isHighlighted.value;
    const highlightedStart = isHighlightedStart.value;
    const highlightedEnd = isHighlightedEnd.value;
    const focused = isFocused.value;
    if (
      prev
      && prev.iso === m.iso
      && prev.label === m.label
      && prev.ariaLabel === m.ariaLabel
      && prev.isStart === start
      && prev.isEnd === end
      && prev.isSelected === selected
      && prev.isHighlighted === highlighted
      && prev.isHighlightedStart === highlightedStart
      && prev.isHighlightedEnd === highlightedEnd
      && prev.isToday === m.isToday
      && prev.outsideView === m.outsideView
      && prev.disabled === m.disabled
      && prev.unavailable === m.unavailable
      && prev.isFocused === focused
    ) {
      return prev;
    }
    return {
      iso: m.iso,
      label: m.label,
      ariaLabel: m.ariaLabel,
      isStart: start,
      isEnd: end,
      isSelected: selected,
      isHighlighted: highlighted,
      isHighlightedStart: highlightedStart,
      isHighlightedEnd: highlightedEnd,
      isToday: m.isToday,
      outsideView: m.outsideView,
      disabled: m.disabled,
      unavailable: m.unavailable,
      isFocused: focused,
    };
  });

  function onClick(event: MouseEvent): void {
    calendar.selectDate(meta.value.clean, event);
  }
  function onPointerenter(): void {
    const m = meta.value;
    if (calendar.anchorStart.value && !m.disabled && !m.unavailable)
      calendar.hoveredDate.value = m.clean;
  }
  function onKeydown(event: KeyboardEvent): void {
    calendar.onCellKeydown(meta.value.clean, event);
  }

  const trigger = definePart(() => {
    const m = meta.value;
    return {
      role: 'button' as const,
      tabindex: m.disabled ? undefined : (isFocused.value ? 0 : -1),
      'aria-label': m.ariaLabel,
      'aria-pressed': isSelected.value ? true : undefined,
      'aria-current': m.isToday ? ('date' as const) : undefined,
      'aria-disabled': m.disabled || m.unavailable || undefined,
      'data-date': m.iso,
      'data-selected': isSelected.value ? '' : undefined,
      'data-selection-start': isStart.value ? '' : undefined,
      'data-selection-end': isEnd.value ? '' : undefined,
      'data-highlighted': isHighlighted.value ? '' : undefined,
      'data-highlighted-start': isHighlightedStart.value ? '' : undefined,
      'data-highlighted-end': isHighlightedEnd.value ? '' : undefined,
      'data-today': m.isToday ? '' : undefined,
      'data-outside-view': m.outsideView ? '' : undefined,
      'data-disabled': m.disabled ? '' : undefined,
      'data-unavailable': m.unavailable ? '' : undefined,
      onClick,
      onPointerenter,
      onKeydown,
    };
  }, element.setRef);

  return {
    state,
    element: element.el,
    parts: { trigger },
  };
}

import type { MaybeRefOrGetter } from 'vue';
import type { UseCalendarReturn } from './useCalendar';
import { isSameMonth } from '@robonen/stdlib';
import { computed, toValue } from 'vue';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';

export function useCalendarHeader() {
  const element = useElement<HTMLElement>();
  const header = definePart(() => ({
    'data-primitives-calendar-header': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { header },
  };
}

export type UseCalendarHeaderReturn = ReturnType<typeof useCalendarHeader>;

export interface UseCalendarHeadingOptions {
  calendar: Pick<UseCalendarReturn, 'headingValue' | 'disabled'>;
}

export function useCalendarHeading(options: UseCalendarHeadingOptions) {
  const { calendar } = options;
  const element = useElement<HTMLElement>();

  const heading = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-primitives-calendar-heading': '',
    'data-disabled': calendar.disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    headingValue: calendar.headingValue,
    element: element.el,
    parts: { heading },
  };
}

export type UseCalendarHeadingReturn = ReturnType<typeof useCalendarHeading>;

export interface UseCalendarPrevOptions {
  calendar: Pick<UseCalendarReturn, 'disabled' | 'isPrevButtonDisabled' | 'prevPage'>;
  prevPage?: (placeholder: Date) => Date;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCalendarPrev(options: UseCalendarPrevOptions) {
  const { calendar } = options;
  const element = useElement<HTMLElement>();

  const isDisabled = computed<boolean>(() =>
    calendar.disabled.value || calendar.isPrevButtonDisabled(options.prevPage));

  const isButtonHost = useNativeButton(element.el, options.nativeButton);

  function onClick(event: MouseEvent): void {
    if (event.defaultPrevented)
      return;
    if (isDisabled.value) {
      event.preventDefault();
      return;
    }
    calendar.prevPage(options.prevPage, 'user');
  }

  const prev = definePart(() => ({
    type: isButtonHost.value ? ('button' as const) : undefined,
    'aria-label': 'Previous',
    disabled: isButtonHost.value && isDisabled.value ? true : undefined,
    'aria-disabled': isDisabled.value ? true : undefined,
    'data-primitives-calendar-prev': '',
    'data-disabled': isDisabled.value ? '' : undefined,
    onClick,
  }), element.setRef);

  return {
    disabled: isDisabled,
    element: element.el,
    parts: { prev },
  };
}

export type UseCalendarPrevReturn = ReturnType<typeof useCalendarPrev>;

export interface UseCalendarNextOptions {
  calendar: Pick<UseCalendarReturn, 'disabled' | 'isNextButtonDisabled' | 'nextPage'>;
  nextPage?: (placeholder: Date) => Date;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useCalendarNext(options: UseCalendarNextOptions) {
  const { calendar } = options;
  const element = useElement<HTMLElement>();

  const isDisabled = computed<boolean>(() =>
    calendar.disabled.value || calendar.isNextButtonDisabled(options.nextPage));

  const isButtonHost = useNativeButton(element.el, options.nativeButton);

  function onClick(event: MouseEvent): void {
    if (event.defaultPrevented)
      return;
    if (isDisabled.value) {
      event.preventDefault();
      return;
    }
    calendar.nextPage(options.nextPage, 'user');
  }

  const next = definePart(() => ({
    type: isButtonHost.value ? ('button' as const) : undefined,
    'aria-label': 'Next',
    disabled: isButtonHost.value && isDisabled.value ? true : undefined,
    'aria-disabled': isDisabled.value ? true : undefined,
    'data-primitives-calendar-next': '',
    'data-disabled': isDisabled.value ? '' : undefined,
    onClick,
  }), element.setRef);

  return {
    disabled: isDisabled,
    element: element.el,
    parts: { next },
  };
}

export type UseCalendarNextReturn = ReturnType<typeof useCalendarNext>;

export interface UseCalendarGridOptions {
  calendar: Pick<UseCalendarReturn, 'placeholder' | 'fullCalendarLabel' | 'readonly' | 'disabled'>;
  month?: MaybeRefOrGetter<Date | undefined>;
}

export function useCalendarGrid(options: UseCalendarGridOptions) {
  const { calendar } = options;
  const element = useElement<HTMLTableElement>();

  const month = computed<Date>((prev) => {
    const next = toValue(options.month) ?? calendar.placeholder.value;
    return prev && isSameMonth(prev, next) ? prev : next;
  });

  const grid = definePart(() => ({
    role: 'grid' as const,
    tabindex: -1,
    'aria-label': calendar.fullCalendarLabel.value,
    'aria-readonly': calendar.readonly.value ? true : undefined,
    'aria-disabled': calendar.disabled.value ? true : undefined,
    'data-primitives-calendar-grid': '',
    'data-readonly': calendar.readonly.value ? '' : undefined,
    'data-disabled': calendar.disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    month,
    element: element.el,
    parts: { grid },
  };
}

export type UseCalendarGridReturn = ReturnType<typeof useCalendarGrid>;

export function useCalendarGridHead() {
  const element = useElement<HTMLTableSectionElement>();
  const head = definePart(() => ({
    role: 'rowgroup' as const,
    'aria-hidden': 'true' as const,
    'data-primitives-calendar-grid-head': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { head },
  };
}

export type UseCalendarGridHeadReturn = ReturnType<typeof useCalendarGridHead>;

export function useCalendarGridBody() {
  const element = useElement<HTMLTableSectionElement>();
  const body = definePart(() => ({
    role: 'rowgroup' as const,
    'data-primitives-calendar-grid-body': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { body },
  };
}

export type UseCalendarGridBodyReturn = ReturnType<typeof useCalendarGridBody>;

export function useCalendarGridRow() {
  const element = useElement<HTMLTableRowElement>();
  const row = definePart(() => ({
    role: 'row' as const,
    'data-primitives-calendar-grid-row': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { row },
  };
}

export type UseCalendarGridRowReturn = ReturnType<typeof useCalendarGridRow>;

export interface UseCalendarHeadCellOptions {
  calendar: Pick<UseCalendarReturn, 'dateAdapter' | 'locale'>;
  day?: MaybeRefOrGetter<Date | undefined>;
}

export function useCalendarHeadCell(options: UseCalendarHeadCellOptions) {
  const { calendar } = options;
  const element = useElement<HTMLTableCellElement>();

  const longLabel = computed<string | undefined>(() => {
    const d = toValue(options.day);
    return d ? calendar.dateAdapter.value.formatWeekday(d, calendar.locale.value, 'long') : undefined;
  });

  const headCell = definePart(() => ({
    scope: 'col' as const,
    'aria-label': longLabel.value,
    'data-primitives-calendar-head-cell': '',
  }), element.setRef);

  return {
    longLabel,
    element: element.el,
    parts: { headCell },
  };
}

export type UseCalendarHeadCellReturn = ReturnType<typeof useCalendarHeadCell>;

export interface UseCalendarCellOptions {
  calendar: Pick<UseCalendarReturn, 'getCellProps'>
    & Partial<Pick<UseCalendarReturn, 'getCellMeta' | 'isDateSelected'>>;
  grid: Pick<UseCalendarGridReturn, 'month'>;
  date: MaybeRefOrGetter<Date>;
}

export function useCalendarCell(options: UseCalendarCellOptions) {
  const { calendar, grid } = options;
  const element = useElement<HTMLTableCellElement>();

  if (calendar.getCellMeta && calendar.isDateSelected) {
    const getCellMeta = calendar.getCellMeta;
    const isDateSelected = calendar.isDateSelected;
    // Static/rarely-changing cell metadata: decoupled from `modelValue` and `focusedDate`.
    const meta = computed((prev) => {
      const next = getCellMeta(toValue(options.date), grid.month.value);
      if (
        prev
        && prev.iso === next.iso
        && prev.disabled === next.disabled
        && prev.unavailable === next.unavailable
        && prev.today === next.today
        && prev.outsideView === next.outsideView
        && prev.outsideVisibleView === next.outsideVisibleView
      ) {
        return prev;
      }
      return next;
    });
    const selected = computed(() => isDateSelected(toValue(options.date)));

    const cell = definePart(() => {
      const m = meta.value;
      const sel = selected.value;
      return {
        role: 'gridcell' as const,
        'aria-selected': sel ? true : undefined,
        'aria-disabled': (m.disabled || m.unavailable) ? true : undefined,
        'data-primitives-calendar-cell': '',
        'data-selected': sel ? '' : undefined,
        'data-disabled': m.disabled ? '' : undefined,
        'data-unavailable': m.unavailable ? '' : undefined,
        'data-outside-view': m.outsideView ? '' : undefined,
        'data-outside-visible-view': m.outsideVisibleView ? '' : undefined,
        'data-today': m.today ? '' : undefined,
      };
    }, element.setRef);

    return {
      element: element.el,
      parts: { cell },
    };
  }

  const cell = definePart(
    () => calendar.getCellProps(toValue(options.date), grid.month.value),
    element.setRef,
  );

  return {
    element: element.el,
    parts: { cell },
  };
}

export type UseCalendarCellReturn = ReturnType<typeof useCalendarCell>;

export interface UseCalendarCellTriggerOptions {
  calendar: Pick<UseCalendarReturn, 'getCellTriggerProps' | 'getDaySlotProps'>
    & Partial<Pick<UseCalendarReturn, 'getCellMeta' | 'isDateSelected' | 'isCellFocused' | 'handleCellClick' | 'handleCellKeyDown' | 'focusedDate'>>;
  grid?: Pick<UseCalendarGridReturn, 'month'> | null;
  day: MaybeRefOrGetter<Date>;
  month?: MaybeRefOrGetter<Date | undefined>;
}

export function useCalendarCellTrigger(options: UseCalendarCellTriggerOptions) {
  const { calendar, grid } = options;
  const element = useElement<HTMLElement>();

  const resolvedMonth = computed<Date>((prev) => {
    const next = toValue(options.month) ?? grid?.month.value ?? toValue(options.day);
    return prev && isSameMonth(prev, next) ? prev : next;
  });

  if (
    calendar.getCellMeta
    && calendar.isDateSelected
    && calendar.isCellFocused
    && calendar.handleCellClick
    && calendar.handleCellKeyDown
    && calendar.focusedDate
  ) {
    const getCellMeta = calendar.getCellMeta;
    const isDateSelected = calendar.isDateSelected;
    const isCellFocused = calendar.isCellFocused;
    const handleCellClick = calendar.handleCellClick;
    const handleCellKeyDown = calendar.handleCellKeyDown;
    const focusedDate = calendar.focusedDate;

    // Static Intl labels & disabled flags: never recompute on focus/selection moves.
    const meta = computed((prev) => {
      const next = getCellMeta(toValue(options.day), resolvedMonth.value);
      if (
        prev
        && prev.iso === next.iso
        && prev.dayValue === next.dayValue
        && prev.ariaLabel === next.ariaLabel
        && prev.disabled === next.disabled
        && prev.unavailable === next.unavailable
        && prev.today === next.today
        && prev.outsideView === next.outsideView
        && prev.outsideVisibleView === next.outsideVisibleView
      ) {
        return prev;
      }
      return next;
    });

    const selected = computed(() => isDateSelected(toValue(options.day)));
    const focused = computed(() => isCellFocused(toValue(options.day), resolvedMonth.value));

    const slotProps = computed((prev) => {
      const m = meta.value;
      const sel = selected.value;
      if (
        prev
        && prev.dayValue === m.dayValue
        && prev.disabled === m.disabled
        && prev.selected === sel
        && prev.today === m.today
        && prev.outsideView === m.outsideView
        && prev.outsideVisibleView === m.outsideVisibleView
        && prev.unavailable === m.unavailable
      ) {
        return prev;
      }
      return {
        dayValue: m.dayValue,
        disabled: m.disabled,
        selected: sel,
        today: m.today,
        outsideView: m.outsideView,
        outsideVisibleView: m.outsideVisibleView,
        unavailable: m.unavailable,
      };
    });

    function onClick(event: MouseEvent): void {
      handleCellClick(event, toValue(options.day), resolvedMonth.value);
    }

    function onFocus(): void {
      focusedDate.value = toValue(options.day);
    }

    function onKeydown(event: KeyboardEvent): void {
      handleCellKeyDown(event, toValue(options.day), resolvedMonth.value);
    }

    const trigger = definePart(() => {
      const m = meta.value;
      const sel = selected.value;
      const foc = focused.value;
      const tabindex = foc
        ? 0
        : (m.outsideView || m.disabled ? undefined : -1);

      return {
        role: 'button' as const,
        'aria-label': m.ariaLabel,
        'aria-pressed': sel ? true : undefined,
        'aria-current': m.today ? ('date' as const) : undefined,
        'aria-disabled': (m.disabled || m.unavailable) ? true : undefined,
        tabindex,
        'data-primitives-calendar-cell-trigger': '',
        'data-value': m.iso,
        'data-selected': sel ? '' : undefined,
        'data-disabled': m.disabled ? '' : undefined,
        'data-unavailable': m.unavailable ? '' : undefined,
        'data-outside-view': m.outsideView ? '' : undefined,
        'data-outside-visible-view': m.outsideVisibleView ? '' : undefined,
        'data-today': m.today ? '' : undefined,
        'data-focused': foc ? '' : undefined,
        onClick,
        onFocus,
        onKeydown,
      };
    }, element.setRef);

    return {
      slotProps,
      element: element.el,
      parts: { trigger },
    };
  }

  const slotProps = computed(() =>
    calendar.getDaySlotProps(toValue(options.day), resolvedMonth.value));

  const trigger = definePart(
    () => calendar.getCellTriggerProps(toValue(options.day), resolvedMonth.value),
    element.setRef,
  );

  return {
    slotProps,
    element: element.el,
    parts: { trigger },
  };
}

export type UseCalendarCellTriggerReturn = ReturnType<typeof useCalendarCellTrigger>;

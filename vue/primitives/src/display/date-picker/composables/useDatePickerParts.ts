import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { UsePopperAnchorOptions } from '../../../overlays/popper/composables/usePopperAnchor';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { DayPeriod, SegmentContent, SegmentPart, SegmentValues, TypeAheadState } from './dateField';
import type { UseDatePickerReturn } from './useDatePicker';
import { hideOthers } from '@robonen/platform/browsers';
import { acquireFocusGuard, useBodyScrollLock } from '@robonen/vue';
import {
  computed,
  markRaw,
  onScopeDispose,
  onWatcherCleanup,
  shallowRef,
  toValue,
  triggerRef,
  watch,
} from 'vue';
import { useDismissable } from '../../../core/behaviors/useDismissable';
import { useFocusScope } from '../../../core/behaviors/useFocusScope';
import { useNativeButton } from '../../../core/behaviors/useNativeButton';
import { usePresence } from '../../../core/behaviors/usePresence';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { usePopperContent } from '../../../overlays/popper/composables/usePopperContent';
import { useConfig } from '../../../utilities/config-provider';
import {
  applySegmentKeydown,
  createSegmentContents,
  initializeSegmentValues,
  isEditableSegmentPart,
  isSegmentValuesComplete,
  resolveHourCycle,
  segmentValuesToDate,
  syncSegmentValues,
} from './dateField';
import { parseLocalizedDate } from './parseLocalized';

export interface UseDatePickerTriggerOptions {
  picker: UseDatePickerReturn;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useDatePickerTrigger(options: UseDatePickerTriggerOptions) {
  const { picker } = options;
  const element = useElement<HTMLElement>();

  const isDisabled = computed<boolean>(() =>
    picker.disabled.value || toValue(options.disabled) === true);

  const isButtonHost = useNativeButton(element.el, options.nativeButton);

  watch([element.el, picker.hasCustomAnchor], ([el, customAnchor], _prev, onCleanup) => {
    picker.triggerElement.value = el;
    if (!customAnchor && el)
      picker.popper.setAnchor(el);
    onCleanup(() => {
      if (picker.triggerElement.value === el)
        picker.triggerElement.value = null;
    });
  }, { immediate: true, flush: 'sync' });

  function onClick(event: MouseEvent): void {
    if (event.defaultPrevented)
      return;
    if (isDisabled.value) {
      event.preventDefault();
      return;
    }
    picker.toggleOpen({ reason: 'press', source: 'user', event });
  }

  const trigger = definePart(() => ({
    id: picker.triggerId.value,
    type: isButtonHost.value ? ('button' as const) : undefined,
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': picker.open.value,
    'aria-controls': picker.contentElement.value ? picker.contentId.value : undefined,
    disabled: isButtonHost.value && isDisabled.value ? true : undefined,
    'aria-disabled': isDisabled.value ? true : undefined,
    'data-state': picker.open.value ? 'open' : 'closed',
    'data-disabled': isDisabled.value ? '' : undefined,
    'data-primitives-date-picker-trigger': '',
    onClick,
  }), element.setRef);

  return {
    disabled: isDisabled,
    element: element.el,
    parts: { trigger },
  };
}

export type UseDatePickerTriggerReturn = ReturnType<typeof useDatePickerTrigger>;

export interface UseDatePickerAnchorOptions extends Omit<UsePopperAnchorOptions, 'popper'> {
  picker: Pick<UseDatePickerReturn, 'popper' | 'registerAnchor'>;
}

export function useDatePickerAnchor(options: UseDatePickerAnchorOptions) {
  const { picker } = options;
  onScopeDispose(picker.registerAnchor());
  return usePopperAnchor({ popper: picker.popper, reference: options.reference });
}

export type UseDatePickerAnchorReturn = ReturnType<typeof useDatePickerAnchor>;

const DATE_PICKER_CONTENT_VARS = Object.freeze({
  outline: 'none',
  '--date-picker-content-transform-origin': 'var(--popper-transform-origin)',
  '--date-picker-content-available-width': 'var(--popper-available-width)',
  '--date-picker-content-available-height': 'var(--popper-available-height)',
  '--date-picker-trigger-width': 'var(--popper-anchor-width)',
  '--date-picker-trigger-height': 'var(--popper-anchor-height)',
});

export interface UseDatePickerContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  picker: UseDatePickerReturn;
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  onPointerDownOutside?: (event: PointerEvent | MouseEvent) => void;
  onFocusOutside?: (event: FocusEvent) => void;
  onInteractOutside?: (event: PointerEvent | MouseEvent | FocusEvent) => void;
  onDismiss?: () => void;
}

export function useDatePickerContent(options: UseDatePickerContentOptions) {
  const { picker } = options;
  const element = useElement<HTMLElement>();

  const presence = usePresence(picker.open);
  const rendered = computed<boolean>(() =>
    presence.isPresent.value || toValue(options.forceMount) === true);

  onScopeDispose(picker.registerPresence(() => presence.isPresent.value));

  const active = computed<HTMLElement | null>(() =>
    picker.open.value ? element.el.value : null);

  watch(active, (el) => {
    picker.contentElement.value = el;
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    if (picker.contentElement.value === element.el.value)
      picker.contentElement.value = null;
  });

  const popperContent = usePopperContent({
    ...options,
    popper: picker.popper,
    open: () => rendered.value,
    dir: picker.dir,
  });

  let interactedOutside = false;
  let pointerDownOutside = false;

  const focusScope = useFocusScope({
    element: active,
    loop: true,
    trapped: () => picker.modal.value && picker.open.value,
    onMountAutoFocus: (event) => {
      interactedOutside = false;
      pointerDownOutside = false;
      options.onOpenAutoFocus?.(event);
      if (event.defaultPrevented)
        return;
      const panel = element.el.value;
      const cell = panel?.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger][data-selected]:not([data-disabled])')
        ?? panel?.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger][data-today]:not([data-outside-view]):not([data-disabled])')
        ?? panel?.querySelector<HTMLElement>('[data-primitives-calendar-cell-trigger]:not([data-outside-view]):not([data-disabled])');
      if (cell) {
        event.preventDefault();
        cell.focus({ preventScroll: true });
      }
    },
    onUnmountAutoFocus: (event) => {
      options.onCloseAutoFocus?.(event);
      if (!event.defaultPrevented) {
        if (picker.modal.value || !interactedOutside)
          picker.triggerElement.value?.focus({ preventScroll: true });
        event.preventDefault();
      }
      interactedOutside = false;
      pointerDownOutside = false;
    },
  });

  const dismissable = useDismissable({
    element: active,
    disableOutsidePointerEvents: () => picker.modal.value,
    onEscapeKeyDown: options.onEscapeKeyDown,
    onPointerDownOutside: (event) => {
      options.onPointerDownOutside?.(event);
      if (picker.modal.value && (event.button === 2 || (event.button === 0 && event.ctrlKey)))
        event.preventDefault();
    },
    onFocusOutside: (event) => {
      options.onFocusOutside?.(event);
      if (picker.modal.value)
        event.preventDefault();
    },
    onInteractOutside: (event) => {
      options.onInteractOutside?.(event);
      if (picker.modal.value)
        return;
      if (!event.defaultPrevented) {
        interactedOutside = true;
        if (event.type === 'pointerdown')
          pointerDownOutside = true;
      }
      const target = event.target as Node | null;
      if (target && picker.triggerElement.value?.contains(target))
        event.preventDefault();
      if (event.type === 'focusin' && pointerDownOutside)
        event.preventDefault();
    },
    onDismiss: (reason, event) => {
      options.onDismiss?.();
      picker.setOpen(false, {
        reason: reason === 'escape' ? 'escape' : 'outside',
        source: 'user',
        event,
      });
    },
  });

  watch(() => (picker.modal.value ? active.value : null), (el) => {
    if (el)
      onWatcherCleanup(hideOthers(el));
  }, { immediate: true, flush: 'post' });

  const { scrollBody } = useConfig();

  watch(
    () => picker.modal.value && picker.open.value && active.value !== null,
    (locked) => {
      if (locked)
        onWatcherCleanup(useBodyScrollLock(scrollBody.value));
    },
    { immediate: true, flush: 'post' },
  );

  watch(
    () => active.value !== null && picker.open.value,
    (onScreen) => {
      if (onScreen)
        onWatcherCleanup(acquireFocusGuard());
    },
    { immediate: true, flush: 'post' },
  );

  function setContentRef(v: unknown): void {
    element.setRef(v);
    presence.setRef(v);
  }

  const basePart = definePart(() => ({
    id: picker.contentId.value,
    role: 'dialog' as const,
    'aria-modal': picker.modal.value ? ('true' as const) : undefined,
    'aria-labelledby': picker.triggerElement.value ? picker.triggerId.value : undefined,
    'aria-label': !picker.triggerElement.value ? picker.calendar.fullCalendarLabel.value : undefined,
    'data-state': picker.open.value ? 'open' : 'closed',
    'data-primitives-date-picker-content': '',
    tabindex: focusScope.tabindex,
    style: DATE_PICKER_CONTENT_VARS,
    onKeydown: focusScope.onKeydown,
  }), setContentRef);

  const content = definePart(() => mergeParts(
    basePart.value,
    { style: dismissable.style.value },
    popperContent.parts.content.value,
  ));

  return {
    rendered,
    popper: popperContent,
    element: element.el,
    parts: {
      wrapper: popperContent.parts.wrapper,
      content,
    },
  };
}

export type UseDatePickerContentReturn = ReturnType<typeof useDatePickerContent>;

export interface UseDatePickerCloseOptions {
  picker: Pick<UseDatePickerReturn, 'open' | 'setOpen'>;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export function useDatePickerClose(options: UseDatePickerCloseOptions) {
  const { picker } = options;
  const element = useElement<HTMLElement>();

  const isButtonHost = useNativeButton(element.el, options.nativeButton);

  const close = definePart(() => ({
    type: isButtonHost.value ? ('button' as const) : undefined,
    'data-state': picker.open.value ? 'open' : 'closed',
    'data-primitives-date-picker-close': '',
    onClick: (event: MouseEvent) => {
      if (!event.defaultPrevented)
        picker.setOpen(false, { reason: 'close', source: 'user', event });
    },
  }), element.setRef);

  return {
    element: element.el,
    parts: { close },
  };
}

export type UseDatePickerCloseReturn = ReturnType<typeof useDatePickerClose>;

export function useDatePickerCalendar() {
  const element = useElement<HTMLElement>();
  const calendar = definePart(() => ({
    'data-primitives-date-picker-calendar': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { calendar },
  };
}

export type UseDatePickerCalendarReturn = ReturnType<typeof useDatePickerCalendar>;

const DEFAULT_PLAIN_FORMAT: Intl.DateTimeFormatOptions = Object.freeze({
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export interface UseDatePickerPlainFieldOptions {
  picker: UseDatePickerReturn;
  /** Allow typing and parsing dates on `Enter` / `blur`. @default false */
  editable?: MaybeRefOrGetter<boolean | undefined>;
  /** `Intl.DateTimeFormatOptions` used for display and localized digit parsing. */
  format?: MaybeRefOrGetter<Intl.DateTimeFormatOptions | undefined>;
  /** Placeholder text when no date is selected. */
  placeholderText?: MaybeRefOrGetter<string | undefined>;
}

export function useDatePickerPlainField(options: UseDatePickerPlainFieldOptions) {
  const { picker } = options;
  const element = useElement<HTMLInputElement>();

  const editable = computed<boolean>(() =>
    toValue(options.editable) === true && !picker.readonly.value && !picker.disabled.value);
  const format = computed<Intl.DateTimeFormatOptions>(() =>
    toValue(options.format) ?? DEFAULT_PLAIN_FORMAT);

  const displayValue = computed<string>(() => {
    const val = picker.modelValue.value;
    if (!val)
      return '';
    return picker.dateAdapter.value.format(val, format.value, picker.locale.value);
  });

  const draft = shallowRef<string>(displayValue.value);
  watch(displayValue, (v) => {
    draft.value = v;
  });

  watch(element.el, (el, _prev, onCleanup) => {
    picker.fieldElement.value = el;
    onCleanup(() => {
      if (picker.fieldElement.value === el)
        picker.fieldElement.value = null;
    });
  }, { immediate: true, flush: 'sync' });

  function commit(event?: Event): void {
    if (!editable.value)
      return;
    const text = draft.value.trim();
    if (!text) {
      picker.commitDate(undefined, { source: 'user', reason: 'clear', event });
      return;
    }
    const adapter = picker.dateAdapter.value;
    const parsed = parseLocalizedDate(text, picker.locale.value, format.value, adapter)
      ?? adapter.parse(text);
    if (parsed)
      picker.commitDate(parsed, { source: 'user', reason: 'field', event });
    else
      draft.value = displayValue.value;
  }

  const input = definePart(() => ({
    value: editable.value ? draft.value : displayValue.value,
    readonly: !editable.value ? true : undefined,
    disabled: picker.disabled.value ? true : undefined,
    placeholder: toValue(options.placeholderText),
    'aria-invalid': picker.isInvalid.value ? true : undefined,
    'aria-disabled': picker.disabled.value ? true : undefined,
    'aria-readonly': !editable.value ? true : undefined,
    'data-disabled': picker.disabled.value ? '' : undefined,
    'data-readonly': !editable.value ? '' : undefined,
    'data-invalid': picker.isInvalid.value ? '' : undefined,
    'data-primitives-date-picker-field': '',
    onInput: (e: Event) => {
      if (editable.value)
        draft.value = (e.target as HTMLInputElement).value;
    },
    onBlur: (e: FocusEvent) => commit(e),
    onKeydown: (e: KeyboardEvent) => {
      if (e.key === 'Enter')
        commit(e);
    },
  }), element.setRef);

  return {
    displayValue,
    editable,
    element: element.el,
    commit,
    parts: { input },
  };
}

export type UseDatePickerPlainFieldReturn = ReturnType<typeof useDatePickerPlainField>;

export interface UseDatePickerFieldOptions {
  picker: UseDatePickerReturn;
  /** Accessible label on the `role="group"` container. @default 'Date' */
  label?: MaybeRefOrGetter<string | undefined>;
}

/**
 * Segmented `role="group"` date/time field managing locale-ordered
 * `role="spinbutton"` segments, per-part `TypeAheadState`, RTL-aware
 * `ArrowLeft`/`ArrowRight` inter-segment focus, and commits back to `picker`.
 */
export function useDatePickerField(options: UseDatePickerFieldOptions) {
  const { picker } = options;
  const element = useElement<HTMLElement>();

  watch(element.el, (el, _prev, onCleanup) => {
    picker.fieldElement.value = el;
    onCleanup(() => {
      if (picker.fieldElement.value === el)
        picker.fieldElement.value = null;
    });
  }, { immediate: true, flush: 'sync' });

  const segmentValues = shallowRef<SegmentValues>(
    picker.modelValue.value
      ? syncSegmentValues(picker.dateAdapter.value, picker.modelValue.value, picker.granularity.value)
      : initializeSegmentValues(picker.granularity.value),
  );

  watch([() => picker.modelValue.value, () => picker.granularity.value], ([val, gran]) => {
    if (val) {
      segmentValues.value = syncSegmentValues(picker.dateAdapter.value, val, gran);
    }
    else if (Object.values(segmentValues.value).every(v => v !== null)) {
      segmentValues.value = initializeSegmentValues(gran);
    }
  });

  const segmentContents = computed<SegmentContent[]>(() =>
    createSegmentContents(
      segmentValues.value,
      picker.placeholder.value,
      picker.granularity.value,
      picker.hourCycle.value,
      picker.locale.value,
    ));

  const segmentMap = shallowRef<Map<HTMLElement, SegmentPart>>(new Map());
  const typeStates = new Map<SegmentPart, TypeAheadState>();

  function getTypeState(part: SegmentPart): TypeAheadState {
    let st = typeStates.get(part);
    if (!st) {
      st = { hasLeftFocus: true, lastKeyZero: false };
      typeStates.set(part, st);
    }
    return st;
  }

  function registerSegment(el: HTMLElement, part: SegmentPart): () => void {
    const key = markRaw(el);
    segmentMap.value.set(key, part);
    triggerRef(segmentMap);
    return () => {
      segmentMap.value.delete(key);
      triggerRef(segmentMap);
    };
  }

  function orderedSegments(): HTMLElement[] {
    const root = element.el.value;
    if (!root)
      return [];
    return [...root.querySelectorAll<HTMLElement>('[data-primitives-date-picker-segment]:not([data-readonly])')];
  }

  function focusSegment(from: HTMLElement, direction: 1 | -1): void {
    const sign = picker.dir.value === 'rtl' ? -direction : direction;
    const els = orderedSegments();
    const index = els.indexOf(from);
    if (index < 0)
      return;
    els[index + sign]?.focus();
  }

  function focusNext(from: HTMLElement): void {
    const els = orderedSegments();
    const index = els.indexOf(from);
    if (index < 0)
      return;
    els[index + 1]?.focus();
  }

  function updateSegment(part: SegmentPart, value: number | string | null): void {
    segmentValues.value = { ...segmentValues.value, [part]: value };
  }

  function commit(event?: Event): void {
    if (picker.readonly.value || picker.disabled.value)
      return;
    if (!isSegmentValuesComplete(segmentValues.value, picker.granularity.value))
      return;
    picker.commitDate(
      segmentValuesToDate(picker.dateAdapter.value, segmentValues.value, picker.granularity.value),
      { source: 'user', reason: 'field', event },
    );
  }

  function getSegmentMeta(part: SegmentPart) {
    const values = segmentValues.value;
    const adapter = picker.dateAdapter.value;
    const match = segmentContents.value.find(s => s.part === part);
    const displayValue = match?.value ?? '';
    const editable = isEditableSegmentPart(part);
    const isEmpty = editable
      && part !== 'dayPeriod'
      && ((values as unknown as Record<string, unknown>)[part] === null
        || (values as unknown as Record<string, unknown>)[part] === undefined);

    let min: number | undefined;
    let max: number | undefined;
    let now: number | undefined;
    let label: string | undefined;

    switch (part) {
      case 'day': {
        const year = adapter.getParts(picker.placeholder.value).year;
        const monthDays = values.month
          ? adapter.getDaysInMonth(adapter.fromParts({ year, month: values.month, day: 1 }))
          : 31;
        min = 1;
        max = monthDays;
        now = values.day ?? undefined;
        label = 'day';
        break;
      }
      case 'month':
        min = 1;
        max = 12;
        now = values.month ?? undefined;
        label = 'month';
        break;
      case 'year':
        min = 1;
        max = 9999;
        now = values.year ?? undefined;
        label = 'year';
        break;
      case 'hour': {
        const is12 = resolveHourCycle(picker.hourCycle.value, picker.locale.value) === 12;
        min = is12 ? 1 : 0;
        max = is12 ? 12 : 23;
        now = values.hour ?? undefined;
        label = 'hour';
        break;
      }
      case 'minute':
        min = 0;
        max = 59;
        now = values.minute ?? undefined;
        label = 'minute';
        break;
      case 'second':
        min = 0;
        max = 59;
        now = values.second ?? undefined;
        label = 'second';
        break;
      case 'dayPeriod':
        min = 0;
        max = 12;
        now = (values.hour ?? 0) % 12;
        label = 'AM/PM';
        break;
    }

    const valueText = isEmpty
      ? 'Empty'
      : (part === 'dayPeriod' ? (values.dayPeriod ?? 'AM') : displayValue);

    return {
      editable,
      isLiteral: part === 'literal',
      displayValue,
      isEmpty,
      min,
      max,
      now,
      label,
      valueText,
    };
  }

  function handleSegmentKeydown(event: KeyboardEvent, part: SegmentPart, hostEl: HTMLElement | null): void {
    if (event.defaultPrevented || !isEditableSegmentPart(part))
      return;
    if (picker.disabled.value || picker.readonly.value)
      return;

    const el = hostEl ?? (event.currentTarget as HTMLElement | null);
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (el)
        focusSegment(el, -1);
      return;
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (el)
        focusSegment(el, 1);
      return;
    }
    if (event.key === 'Tab' || event.key === 'Shift')
      return;

    event.preventDefault();
    const state = getTypeState(part);
    state.hasLeftFocus = false;

    const result = applySegmentKeydown(event, {
      adapter: picker.dateAdapter.value,
      part,
      values: segmentValues.value,
      placeholder: picker.placeholder.value,
      granularity: picker.granularity.value,
      hourCycle: picker.hourCycle.value,
      step: picker.step.value,
      locale: picker.locale.value,
      state,
      focusNext: () => {
        if (el)
          focusNext(el);
      },
    });

    if (!result)
      return;

    updateSegment(result.part, result.value);
    if (result.dayPeriod !== undefined)
      updateSegment('dayPeriod', result.dayPeriod as DayPeriod);
    if (typeof result.hour === 'number')
      updateSegment('hour', result.hour);

    commit(event);
  }

  function getSegmentProps(part: SegmentPart, hostGetter?: () => HTMLElement | null) {
    const meta = getSegmentMeta(part);
    if (meta.isLiteral) {
      return {
        'aria-hidden': 'true' as const,
        'data-primitives-date-picker-segment': part,
        'data-readonly': '',
      };
    }

    const isDisabled = picker.disabled.value;
    const isReadonly = picker.readonly.value;
    const isInvalid = picker.isInvalid.value;

    return {
      role: 'spinbutton' as const,
      contenteditable: false,
      tabindex: isDisabled ? undefined : 0,
      'aria-label': meta.label,
      'aria-valuemin': meta.min,
      'aria-valuemax': meta.max,
      'aria-valuenow': meta.now,
      'aria-valuetext': meta.valueText,
      'aria-disabled': isDisabled ? true : undefined,
      'aria-readonly': isReadonly ? true : undefined,
      'aria-invalid': isInvalid ? true : undefined,
      'data-primitives-date-picker-segment': part,
      'data-placeholder': meta.isEmpty ? '' : undefined,
      'data-disabled': isDisabled ? '' : undefined,
      'data-readonly': isReadonly ? '' : undefined,
      'data-invalid': isInvalid ? '' : undefined,
      spellcheck: 'false' as const,
      autocorrect: 'off' as const,
      inputmode: 'numeric' as const,
      onKeydown: (e: KeyboardEvent) => handleSegmentKeydown(e, part, hostGetter?.() ?? null),
      onFocusout: () => {
        getTypeState(part).hasLeftFocus = true;
      },
    };
  }

  const field = definePart(() => ({
    role: 'group' as const,
    'aria-label': toValue(options.label),
    'data-primitives-date-picker-field-root': '',
    'aria-disabled': picker.disabled.value ? true : undefined,
    'aria-readonly': picker.readonly.value ? true : undefined,
    'aria-invalid': picker.isInvalid.value ? true : undefined,
    'data-disabled': picker.disabled.value ? '' : undefined,
    'data-readonly': picker.readonly.value ? '' : undefined,
    'data-invalid': picker.isInvalid.value ? '' : undefined,
    dir: picker.dir.value,
  }), element.setRef);

  return {
    dateAdapter: picker.dateAdapter,
    locale: picker.locale,
    dir: picker.dir,
    placeholder: picker.placeholder,
    disabled: picker.disabled,
    readonly: picker.readonly,
    isInvalid: picker.isInvalid,
    hourCycle: picker.hourCycle,
    granularity: picker.granularity,
    segmentValues: segmentValues as ShallowRef<SegmentValues>,
    segmentContents,
    element: element.el,
    registerSegment,
    focusSegment,
    focusNext,
    updateSegment,
    commit,
    getSegmentMeta,
    getSegmentProps,
    parts: { field },
  };
}

export type UseDatePickerFieldReturn = ReturnType<typeof useDatePickerField>;

export interface UseDatePickerSegmentOptions {
  field: UseDatePickerFieldReturn;
  part: MaybeRefOrGetter<SegmentPart>;
  value?: MaybeRefOrGetter<string | undefined>;
}

export function useDatePickerSegment(options: UseDatePickerSegmentOptions) {
  const { field } = options;
  const element = useElement<HTMLElement>();

  const resolvedPart = computed<SegmentPart>(() => toValue(options.part));
  const isLiteral = computed<boolean>(() => resolvedPart.value === 'literal');
  const displayValue = computed<string>(() =>
    toValue(options.value) ?? field.getSegmentMeta(resolvedPart.value).displayValue);

  watch(
    [element.el, resolvedPart, () => field.readonly.value],
    ([el, p, ro], _prev, onCleanup) => {
      if (!el || ro || !isEditableSegmentPart(p))
        return;
      const unregister = field.registerSegment(el, p);
      onCleanup(unregister);
    },
    { immediate: true, flush: 'post' },
  );

  const segment = definePart(
    () => field.getSegmentProps(resolvedPart.value, () => element.el.value),
    element.setRef,
  );

  return {
    isLiteral,
    displayValue,
    element: element.el,
    parts: { segment },
  };
}

export type UseDatePickerSegmentReturn = ReturnType<typeof useDatePickerSegment>;

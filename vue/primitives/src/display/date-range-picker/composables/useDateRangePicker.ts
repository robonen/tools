import type { DateRangeValue } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PartRef } from '../../../core/parts';
import type { UsePopperContentOptions } from '../../../overlays/popper/composables/usePopperContent';
import type { Direction } from '../../../utilities/config-provider';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { combineRefs, definePart, mergeParts, useElement } from '../../../core/parts';
import { useDateRangeField } from '../../../forms/date-range-field/composables/useDateRangeField';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { usePopperAnchor } from '../../../overlays/popper/composables/usePopperAnchor';
import { usePopperPopupContent } from '../../../overlays/popper/composables/usePopperPopupContent';
import { useRangeCalendar } from '../../range-calendar/composables/useRangeCalendar';

export type DateRangePickerOpenReason = 'trigger' | 'select' | 'dismiss' | 'programmatic';

export interface UseDateRangePickerOptions {
  modelValue?: MaybeRefOrGetter<DateRangeValue | null | undefined>;
  defaultValue?: DateRangeValue | null;
  open?: MaybeRefOrGetter<boolean | undefined>;
  defaultOpen?: boolean;
  closeOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  minValue?: MaybeRefOrGetter<Date | null | undefined>;
  maxValue?: MaybeRefOrGetter<Date | null | undefined>;
  numberOfMonths?: MaybeRefOrGetter<number | undefined>;
  locale?: MaybeRefOrGetter<string | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onChange?: (value: DateRangeValue) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<DateRangePickerOpenReason>) => void;
}

export function useDateRangePicker(options: UseDateRangePickerOptions = {}) {
  const triggerEl = useElement<HTMLElement>();
  const contentId = useId(undefined, 'date-range-picker-content');
  const closeOnSelect = computed(() => toValue(options.closeOnSelect) !== false);

  const openModel = useControllable<boolean, DateRangePickerOpenReason>({
    value: options.open,
    defaultValue: options.defaultOpen ?? false,
    onChange: options.onOpenChange,
  });

  const open = computed(() => openModel.value.value);

  const field = useDateRangeField({
    modelValue: options.modelValue,
    defaultValue: options.defaultValue,
    minValue: options.minValue,
    maxValue: options.maxValue,
    locale: options.locale,
    dir: options.dir,
    disabled: options.disabled,
    readonly: options.readonly,
    required: options.required,
    name: options.name,
    form: options.form,
    id: options.id,
    agent: false,
    onChange: next => options.onChange?.(next),
  });

  const calendar = useRangeCalendar({
    modelValue: () => field.value.value,
    minValue: options.minValue,
    maxValue: options.maxValue,
    numberOfMonths: options.numberOfMonths,
    locale: options.locale,
    dir: options.dir,
    disabled: field.disabled,
    readonly: field.readonly,
    agent: false,
    onChange: (next) => {
      field.setValue(next, { reason: 'input', source: 'user' });
      if (closeOnSelect.value && next.start && next.end)
        setOpen(false, { reason: 'select', source: 'user' });
    },
  });

  const popper = usePopper();
  const anchor = usePopperAnchor({ popper });

  function setOpen(next: boolean, init?: ChangeInit<DateRangePickerOpenReason>): boolean {
    if (field.disabled.value && next)
      return false;
    return openModel.set(next, init ?? { reason: 'programmatic', source: 'api' });
  }

  const isTriggerNativeButton = useNativeButton(triggerEl.el);

  function onTriggerClick(event: MouseEvent): void {
    if (!field.disabled.value)
      setOpen(!open.value, { reason: 'trigger', source: 'user', event });
  }

  const root = definePart(() => mergeParts(field.parts.root.value, anchor.parts.anchor.value, {
    'data-state': open.value ? 'open' : 'closed',
    'data-date-range-picker': '',
  }));

  const trigger = definePart(() => ({
    ...nativeButtonAttrs(isTriggerNativeButton.value, field.disabled.value),
    'aria-haspopup': 'dialog' as const,
    'aria-expanded': open.value,
    'aria-controls': open.value ? contentId.value : undefined,
    'aria-label': 'Open date range calendar',
    'data-state': open.value ? 'open' : 'closed',
    onClick: onTriggerClick,
  }), triggerEl.setRef);

  useAgentDescriptor({
    kind: 'date-range-picker',
    element: () => field.element.value,
    disabled: () => field.disabled.value,
    state: () => ({
      value: field.formatted.value || null,
      open: open.value,
      invalid: field.isInvalid.value,
    }),
    actions: {
      setValue: (raw: unknown) => {
        if (field.disabled.value || field.readonly.value)
          return;
        if (typeof raw === 'string')
          field.setValue(raw, { reason: 'input', source: 'agent' });
        else if (typeof raw === 'object' && raw !== null && ('start' in raw || 'end' in raw))
          field.setValue(raw as DateRangeValue, { reason: 'input', source: 'agent' });
      },
      setOpen: (next: unknown) => {
        setOpen(Boolean(next), { reason: 'programmatic', source: 'agent' });
      },
    },
  });

  return {
    id: field.id,
    contentId,
    open,
    value: field.value,
    formatted: field.formatted,
    segments: field.segments,
    isInvalid: field.isInvalid,
    disabled: field.disabled,
    readonly: field.readonly,
    hasInput: field.hasInput,
    field,
    calendar,
    popper,
    element: field.element,
    triggerElement: triggerEl.el,
    setOpen,
    setValue: field.setValue,
    parts: {
      root,
      trigger,
      input: field.parts.input,
    },
  };
}

export type UseDateRangePickerReturn = ReturnType<typeof useDateRangePicker>;

export interface UseDateRangePickerContentOptions extends Omit<UsePopperContentOptions, 'popper'> {
  picker: UseDateRangePickerReturn;
  presenceRef?: PartRef;
}

export function useDateRangePickerContent(options: UseDateRangePickerContentOptions) {
  const { picker, presenceRef, ...popperOptions } = options;
  const calendarRef = picker.calendar.parts.root.value.ref as PartRef | undefined;
  return usePopperPopupContent({
    popper: picker.popper,
    open: picker.open,
    ignoreOutside: picker.triggerElement,
    onDismiss: () => {
      picker.setOpen(false, { reason: 'dismiss', source: 'user' });
    },
    focusScope: true,
    returnFocusTo: picker.triggerElement,
    extraRef: combineRefs(calendarRef, presenceRef),
    ...popperOptions,
    attrs: () => ({
      id: picker.contentId.value,
      role: 'dialog' as const,
      'aria-label': 'Date range calendar',
      'data-state': picker.open.value ? 'open' : 'closed',
    }),
  });
}

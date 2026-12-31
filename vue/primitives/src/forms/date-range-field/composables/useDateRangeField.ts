import type { DateRangeValue } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type { DateFieldSegmentPart } from '../../date-field/composables/useDateField';
import { formatIsoDateRange, isAfterDay, normalizeDateRange, parseIsoDateRange } from '@robonen/stdlib';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection, useLocale } from '../../../utilities/config-provider';
import { useDateField, useDateFieldSegment } from '../../date-field/composables/useDateField';

export type { DateRangeValue };

export type DateRangeFieldSide = 'start' | 'end';
export type DateRangeFieldChangeReason = 'input' | 'step' | 'clear' | 'reset' | 'programmatic';

export interface UseDateRangeFieldOptions {
  modelValue?: MaybeRefOrGetter<DateRangeValue | null | undefined>;
  defaultValue?: DateRangeValue | null;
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
  /** Set to `false` when embedded inside `useDateRangePicker`. @default true */
  agent?: boolean;
  onBeforeChange?: (value: DateRangeValue, details: ChangeDetails<DateRangeFieldChangeReason>) => void;
  onChange?: (value: DateRangeValue, details: ChangeDetails<DateRangeFieldChangeReason>) => void;
}

export function useDateRangeField(options: UseDateRangeFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'date-range-field');
  const locale = useLocale(computed(() => toValue(options.locale)));
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);

  const initialDefault = normalizeDateRange(options.defaultValue);

  const model = useControllable<DateRangeValue, DateRangeFieldChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : normalizeDateRange(v);
    }),
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<DateRangeValue>(() => model.value.value);

  const startField = useDateField({
    modelValue: () => value.value.start,
    minValue: options.minValue,
    maxValue: options.maxValue,
    locale: options.locale,
    dir: options.dir,
    disabled,
    readonly,
    required,
    labelPrefix: 'Start',
    agent: false,
    onChange: (next, details) => {
      model.set({ start: next, end: value.value.end }, { reason: details.reason, source: details.source, event: details.event });
    },
  });

  const endField = useDateField({
    modelValue: () => value.value.end,
    minValue: options.minValue,
    maxValue: options.maxValue,
    locale: options.locale,
    dir: options.dir,
    disabled,
    readonly,
    required,
    labelPrefix: 'End',
    agent: false,
    onChange: (next, details) => {
      model.set({ start: value.value.start, end: next }, { reason: details.reason, source: details.source, event: details.event });
    },
  });

  const isInvalid = computed<boolean>(() => {
    if (startField.isInvalid.value || endField.isInvalid.value)
      return true;
    const s = value.value.start;
    const e = value.value.end;
    return Boolean(s && e && isAfterDay(s, e));
  });

  const formatted = computed<string>(() => formatIsoDateRange(value.value));

  const segments = computed(() => ({
    start: startField.segments.value,
    end: endField.segments.value,
  }));

  function setValue(next: DateRangeValue | string, init?: ChangeInit<DateRangeFieldChangeReason>): boolean {
    if (typeof next === 'string') {
      const trimmed = next.trim();
      if (!trimmed)
        return model.set({ start: null, end: null }, init ?? { reason: 'programmatic', source: 'api' });
      const parsed = parseIsoDateRange(trimmed);
      if (!parsed.start && !parsed.end)
        return false;
      return model.set(parsed, init ?? { reason: 'programmatic', source: 'api' });
    }
    return model.set(normalizeDateRange(next), init ?? { reason: 'programmatic', source: 'api' });
  }

  const formControl = useFormControl({
    name: options.name,
    form: options.form,
    disabled,
    required,
    value: () => formatted.value,
    onReset: () => {
      model.set(initialDefault, { reason: 'reset', source: 'user' });
    },
  });

  const root = definePart(() => ({
    id: id.value,
    role: 'group' as const,
    dir: dir.value,
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-invalid': isInvalid.value ? '' : undefined,
    'data-date-range-field': '',
  }), element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'date-range-field',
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
          if (typeof raw === 'string')
            setValue(raw, { reason: 'input', source: 'agent' });
          else if (typeof raw === 'object' && raw !== null && ('start' in raw || 'end' in raw))
            setValue(raw as DateRangeValue, { reason: 'input', source: 'agent' });
        },
      },
    });
  }

  return {
    id,
    value,
    formatted,
    segments,
    isInvalid,
    startField,
    endField,
    locale,
    dir,
    disabled,
    readonly,
    required,
    hasInput: formControl.hasInput,
    element: element.el,
    setValue,
    parts: {
      root,
      input: formControl.input,
    },
  };
}

export type UseDateRangeFieldReturn = ReturnType<typeof useDateRangeField>;

export interface UseDateRangeFieldSegmentOptions {
  field: UseDateRangeFieldReturn;
  type: MaybeRefOrGetter<DateRangeFieldSide>;
  part: MaybeRefOrGetter<DateFieldSegmentPart>;
}

export function useDateRangeFieldSegment(options: UseDateRangeFieldSegmentOptions) {
  const side = toValue(options.type) === 'end' ? 'end' : 'start';
  return useDateFieldSegment({
    field: side === 'end' ? options.field.endField : options.field.startField,
    part: options.part,
  });
}

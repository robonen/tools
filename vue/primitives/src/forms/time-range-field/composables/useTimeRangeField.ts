import type { TimeRangeValue } from '@robonen/stdlib';
import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type { TimeFieldSegmentPart, TimeGranularity, TimeHourCycle, TimeValue } from '../../time-field/composables/time';
import { compareTime, formatIsoTimeRange, parseIsoTimeRange } from '@robonen/stdlib';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection, useLocale } from '../../../utilities/config-provider';
import { useTimeField, useTimeFieldSegment } from '../../time-field/composables/useTimeField';

export type { TimeRangeValue };

export type TimeRangeFieldSide = 'start' | 'end';
export type TimeRangeFieldChangeReason = 'input' | 'step' | 'clear' | 'reset' | 'programmatic';

export interface UseTimeRangeFieldOptions {
  modelValue?: MaybeRefOrGetter<TimeRangeValue | null | undefined>;
  defaultValue?: TimeRangeValue | null;
  minValue?: MaybeRefOrGetter<TimeValue | null | undefined>;
  maxValue?: MaybeRefOrGetter<TimeValue | null | undefined>;
  granularity?: MaybeRefOrGetter<TimeGranularity | undefined>;
  hourCycle?: MaybeRefOrGetter<TimeHourCycle | undefined>;
  locale?: MaybeRefOrGetter<string | undefined>;
  dir?: MaybeRefOrGetter<Direction | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: TimeRangeValue, details: ChangeDetails<TimeRangeFieldChangeReason>) => void;
  onChange?: (value: TimeRangeValue, details: ChangeDetails<TimeRangeFieldChangeReason>) => void;
}

export function useTimeRangeField(options: UseTimeRangeFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'time-range-field');
  const locale = useLocale(computed(() => toValue(options.locale)));
  const dir = useDirection(computed(() => toValue(options.dir)));
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);
  const granularity = computed<TimeGranularity>(() => toValue(options.granularity) ?? 'minute');

  const initialDefault: TimeRangeValue = options.defaultValue
    ? { start: options.defaultValue.start ?? null, end: options.defaultValue.end ?? null }
    : { start: null, end: null };

  const model = useControllable<TimeRangeValue, TimeRangeFieldChangeReason>({
    value: computed(() => {
      const v = toValue(options.modelValue);
      return v === undefined ? undefined : (v ? { start: v.start ?? null, end: v.end ?? null } : { start: null, end: null });
    }),
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = computed<TimeRangeValue>(() => model.value.value);

  const startField = useTimeField({
    modelValue: () => value.value.start,
    minValue: options.minValue,
    maxValue: options.maxValue,
    granularity: options.granularity,
    hourCycle: options.hourCycle,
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

  const endField = useTimeField({
    modelValue: () => value.value.end,
    minValue: options.minValue,
    maxValue: options.maxValue,
    granularity: options.granularity,
    hourCycle: options.hourCycle,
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
    return Boolean(s && e && compareTime(s, e) > 0);
  });

  const formatted = computed<string>(() => formatIsoTimeRange(value.value, granularity.value));

  const segments = computed(() => ({
    start: startField.segments.value,
    end: endField.segments.value,
  }));

  function setValue(next: TimeRangeValue | string, init?: ChangeInit<TimeRangeFieldChangeReason>): boolean {
    if (typeof next === 'string') {
      const trimmed = next.trim();
      if (!trimmed)
        return model.set({ start: null, end: null }, init ?? { reason: 'programmatic', source: 'api' });
      const parsed = parseIsoTimeRange(trimmed);
      if (!parsed.start && !parsed.end)
        return false;
      return model.set(parsed, init ?? { reason: 'programmatic', source: 'api' });
    }
    return model.set(
      { start: next.start ?? null, end: next.end ?? null },
      init ?? { reason: 'programmatic', source: 'api' },
    );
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
    'data-time-range-field': '',
  }), element.setRef);

  useAgentDescriptor({
    kind: 'time-range-field',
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
          setValue(raw as TimeRangeValue, { reason: 'input', source: 'agent' });
      },
    },
  });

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

export type UseTimeRangeFieldReturn = ReturnType<typeof useTimeRangeField>;

export interface UseTimeRangeFieldSegmentOptions {
  field: UseTimeRangeFieldReturn;
  type: MaybeRefOrGetter<TimeRangeFieldSide>;
  part: MaybeRefOrGetter<TimeFieldSegmentPart>;
}

export function useTimeRangeFieldSegment(options: UseTimeRangeFieldSegmentOptions) {
  const side = toValue(options.type) === 'end' ? 'end' : 'start';
  return useTimeFieldSegment({
    field: side === 'end' ? options.field.endField : options.field.startField,
    part: options.part,
  });
}

<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { TimeGranularity, TimeHourCycle, TimeValue } from '../../composables/time';
import { ref } from 'vue';
import { formatIsoTime, useTimeField, useTimeFieldSegment } from '../../index';

const props = withDefaults(defineProps<{
  defaultValue?: TimeValue | null;
  granularity?: TimeGranularity;
  hourCycle?: TimeHourCycle;
  locale?: string;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  name?: string;
  minValue?: TimeValue | null;
  maxValue?: TimeValue | null;
}>(), {
  defaultValue: () => ({ hour: 14, minute: 30 }),
  granularity: 'minute',
  hourCycle: 24,
  locale: 'en-GB',
  dir: 'ltr',
  disabled: false,
  readonly: false,
  name: undefined,
  minValue: undefined,
  maxValue: undefined,
});

const value = ref<TimeValue | null>(props.defaultValue ? { ...props.defaultValue } : null);

const field = useTimeField({
  modelValue: value,
  granularity: () => props.granularity,
  hourCycle: () => props.hourCycle,
  locale: () => props.locale,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  onChange: (next) => {
    value.value = next;
  },
});

const hourApi = useTimeFieldSegment({ field, part: 'hour' });
const minuteApi = useTimeFieldSegment({ field, part: 'minute' });
const secondApi = useTimeFieldSegment({ field, part: 'second' });
const periodApi = useTimeFieldSegment({ field, part: 'dayPeriod' });

const { root, input } = field.parts;
const { hasInput } = field;
const { segment: hourSeg } = hourApi.parts;
const { segment: minuteSeg } = minuteApi.parts;
const { segment: secondSeg } = secondApi.parts;
const { segment: periodSeg } = periodApi.parts;

function textOf(part: 'hour' | 'minute' | 'second' | 'dayPeriod'): string {
  return field.segments.value.find(s => s.part === part)?.value ?? '';
}
</script>

<template>
  <form>
    <div v-bind="root" :ref="root.ref" aria-label="Appointment time">
      <span v-bind="hourSeg" :ref="hourSeg.ref">{{ textOf('hour') }}</span>
      <span aria-hidden="true" data-segment="literal">:</span>
      <span v-bind="minuteSeg" :ref="minuteSeg.ref">{{ textOf('minute') }}</span>
      <template v-if="props.granularity === 'second'">
        <span aria-hidden="true" data-segment="literal">:</span>
        <span v-bind="secondSeg" :ref="secondSeg.ref">{{ textOf('second') }}</span>
      </template>
      <template v-if="props.hourCycle === 12">
        <span aria-hidden="true" data-segment="literal"> </span>
        <span v-bind="periodSeg" :ref="periodSeg.ref">{{ textOf('dayPeriod') }}</span>
      </template>
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </div>
    <output>{{ formatIsoTime(value, props.granularity) }}</output>
  </form>
</template>

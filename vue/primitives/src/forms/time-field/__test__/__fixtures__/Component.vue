<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { TimeGranularity, TimeHourCycle, TimeValue } from '../../composables/time';
import { ref } from 'vue';
import { TimeFieldRoot, TimeFieldSegment, formatIsoTime } from '../../index';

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
</script>

<template>
  <form>
    <TimeFieldRoot
      v-model="value"
      aria-label="Appointment time"
      :granularity="props.granularity"
      :hour-cycle="props.hourCycle"
      :locale="props.locale"
      :dir="props.dir"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :name="props.name"
      :min-value="props.minValue"
      :max-value="props.maxValue"
      v-slot="{ segments }"
    >
      <TimeFieldSegment
        v-for="(seg, i) in segments"
        :key="`${seg.part}-${i}`"
        :part="seg.part"
      >
        {{ seg.value }}
      </TimeFieldSegment>
    </TimeFieldRoot>
    <output>{{ formatIsoTime(value, props.granularity) }}</output>
  </form>
</template>

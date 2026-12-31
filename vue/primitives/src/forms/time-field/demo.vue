<script setup lang="ts">
import type { TimeValue } from './index';
import { ref } from 'vue';
import { formatIsoTime, TimeFieldRoot, TimeFieldSegment } from './index';

const meetingTime = ref<TimeValue | null>({ hour: 14, minute: 30, second: 0 });
const alarmTime = ref<TimeValue | null>({ hour: 8, minute: 15 });
</script>

<template>
  <div class="demo-card grid w-full max-w-md grid-cols-1 gap-5 p-5 text-fg sm:grid-cols-2">
    <div class="flex flex-col gap-2">
      <span class="demo-label">24-hour · seconds</span>
      <TimeFieldRoot
        v-model="meetingTime"
        aria-label="Meeting time"
        granularity="second"
        :hour-cycle="24"
        class="inline-flex w-fit items-center rounded-lg border border-border bg-bg px-3 py-2 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring"
        v-slot="{ segments }"
      >
        <TimeFieldSegment
          v-for="(seg, i) in segments"
          :key="`${seg.part}-${i}`"
          :part="seg.part"
          class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[placeholder]:text-fg-subtle data-[segment=literal]:px-0 data-[segment=literal]:text-fg-subtle"
        >
          {{ seg.value }}
        </TimeFieldSegment>
      </TimeFieldRoot>
      <span class="font-mono text-xs text-fg-muted">
        ISO: {{ formatIsoTime(meetingTime, 'second') || 'empty' }}
      </span>
    </div>

    <div class="flex flex-col gap-2">
      <span class="demo-label">12-hour · en-US</span>
      <TimeFieldRoot
        v-model="alarmTime"
        aria-label="Alarm time"
        locale="en-US"
        :hour-cycle="12"
        class="inline-flex w-fit items-center rounded-lg border border-border bg-bg px-3 py-2 font-mono text-sm focus-within:border-accent focus-within:ring-2 focus-within:ring-ring"
        v-slot="{ segments }"
      >
        <TimeFieldSegment
          v-for="(seg, i) in segments"
          :key="`${seg.part}-${i}`"
          :part="seg.part"
          class="rounded px-0.5 tabular-nums outline-none focus:bg-accent focus:text-accent-fg data-[placeholder]:text-fg-subtle data-[segment=literal]:px-0 data-[segment=literal]:text-fg-subtle"
        >
          {{ seg.value }}
        </TimeFieldSegment>
      </TimeFieldRoot>
      <span class="font-mono text-xs text-fg-muted">
        ISO: {{ formatIsoTime(alarmTime, 'minute') || 'empty' }}
      </span>
    </div>
  </div>
</template>

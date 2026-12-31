<script setup lang="ts">
import { onUpdated, ref } from 'vue';
import { definePart } from '../core/parts';
import { useTabs } from '../disclosure/tabs/composables/useTabs';
import { useTabsContent } from '../disclosure/tabs/composables/useTabsContent';
import { useTabsTrigger } from '../disclosure/tabs/composables/useTabsTrigger';
import { useDateField, useDateFieldSegment } from '../forms/date-field/composables/useDateField';
import { useListbox } from '../selection/listbox/composables/useListbox';
import { useListboxOption } from '../selection/listbox/composables/useListboxOption';
import ReactivityItem from './ReactivityItem.vue';

export interface ReactivityProbeApi {
  bumpNoop: () => void;
  toggleActive: () => void;
  selectTab: (val: string) => void;
  selectOption: (val: string) => void;
  stepDay: () => void;
  resetCounts: () => void;
  getCounts: () => {
    partBindRuns: number;
    partUpdated: number;
    tabTriggers: number[];
    optionTriggers: number[];
    segmentTriggers: { year: number; month: number; day: number };
  };
}

const props = defineProps<{
  onReady: (api: ReactivityProbeApi) => void;
}>();

// 1. Standalone definePart stability probe:
// Measuring `readProbePart()` (called directly inside `v-bind="readProbePart()"`)
// verifies that BOTH Vue 3.5 VDOM's render effect AND Vue 3.6 Vapor's
// `setDynamicProps` `RenderEffect` completely skip execution when `definePart`
// returns `prev` (note: `onRenderTriggered` fires in the push phase before lazy
// `computed` evaluation, whereas `readProbePart` + `onUpdated` measure actual
// effect execution).
const noopTick = ref(0);
const active = ref(false);
let partBindRuns = 0;
let partUpdated = 0;
const stableClick = () => {};

const probePart = definePart(() => {
  void noopTick.value;
  return {
    type: 'button' as const,
    'data-probe': 'part',
    'data-state': active.value ? 'on' : 'off',
    style: { opacity: '1', cursor: 'pointer' },
    onClick: stableClick,
  };
});

function readProbePart() {
  partBindRuns++;
  return probePart.value;
}

onUpdated(() => {
  partUpdated++;
});

// 2. Tabs 6-tab fanout probe.
const tabs = useTabs<string>({ defaultValue: 't0' });
const tabValues = ['t0', 't1', 't2', 't3', 't4', 't5'] as const;
const tabTriggers = [0, 0, 0, 0, 0, 0];
const tabItems = tabValues.map((val, i) => {
  const trigger = useTabsTrigger({ tabs, value: val });
  useTabsContent({ tabs, value: val });
  return {
    val,
    trigger,
    onTrigger: () => {
      tabTriggers[i]!++;
    },
  };
});

// 3. Listbox 8-option fanout probe.
const listbox = useListbox<string>({ defaultValue: 'o0' });
const optValues = ['o0', 'o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7'] as const;
const optionTriggers = [0, 0, 0, 0, 0, 0, 0, 0];
const optItems = optValues.map((val, i) => {
  const opt = useListboxOption({ listbox, value: val });
  return {
    val,
    opt,
    onTrigger: () => {
      optionTriggers[i]!++;
    },
  };
});

// 4. DateField sibling segment isolation probe.
const dateField = useDateField({ defaultValue: new Date(2026, 5, 10), agent: false });
const yearSeg = useDateFieldSegment({ field: dateField, part: 'year' });
const monthSeg = useDateFieldSegment({ field: dateField, part: 'month' });
const daySeg = useDateFieldSegment({ field: dateField, part: 'day' });
const segmentTriggers = { year: 0, month: 0, day: 0 };

const onYearTrigger = () => {
  segmentTriggers.year++;
};
const onMonthTrigger = () => {
  segmentTriggers.month++;
};
const onDayTrigger = () => {
  segmentTriggers.day++;
};

props.onReady({
  bumpNoop: () => {
    noopTick.value++;
  },
  toggleActive: () => {
    active.value = !active.value;
  },
  selectTab: (val: string) => {
    tabs.select(val);
  },
  selectOption: (val: string) => {
    listbox.select(val);
  },
  stepDay: () => {
    dateField.stepSegment('day', 1);
  },
  resetCounts: () => {
    partBindRuns = 0;
    partUpdated = 0;
    tabTriggers.fill(0);
    optionTriggers.fill(0);
    segmentTriggers.year = 0;
    segmentTriggers.month = 0;
    segmentTriggers.day = 0;
  },
  getCounts: () => ({
    partBindRuns,
    partUpdated,
    tabTriggers: [...tabTriggers],
    optionTriggers: [...optionTriggers],
    segmentTriggers: { ...segmentTriggers },
  }),
});
</script>

<template>
  <div>
    <button v-bind="readProbePart()">
      Probe
    </button>

    <div v-bind="tabs.parts.list.value">
      <ReactivityItem
        v-for="item in tabItems"
        :key="item.val"
        :bindings="item.trigger.parts.trigger.value"
        :label="item.val"
        :on-trigger="item.onTrigger"
      />
    </div>

    <div v-bind="listbox.parts.root.value">
      <ReactivityItem
        v-for="item in optItems"
        :key="item.val"
        :bindings="item.opt.parts.option.value"
        :label="item.val"
        :on-trigger="item.onTrigger"
      />
    </div>

    <div v-bind="dateField.parts.root.value">
      <ReactivityItem
        :bindings="yearSeg.parts.segment.value"
        :label="yearSeg.descriptor.value?.value ?? ''"
        :on-trigger="onYearTrigger"
      />
      <ReactivityItem
        :bindings="monthSeg.parts.segment.value"
        :label="monthSeg.descriptor.value?.value ?? ''"
        :on-trigger="onMonthTrigger"
      />
      <ReactivityItem
        :bindings="daySeg.parts.segment.value"
        :label="daySeg.descriptor.value?.value ?? ''"
        :on-trigger="onDayTrigger"
      />
    </div>
  </div>
</template>

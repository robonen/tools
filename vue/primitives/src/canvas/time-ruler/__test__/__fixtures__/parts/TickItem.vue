<script setup lang="ts">
import type { Tick } from '../../../../../internal/scale';
import { useTimeRulerLabel, useTimeRulerTick } from '../../../index';

const props = defineProps<{
  tick: Tick;
}>();

const tickApi = useTimeRulerTick({ tick: () => props.tick });
const labelApi = useTimeRulerLabel({ tick: () => props.tick });

const { parts: { tick: tickPart } } = tickApi;
const { parts: { label } } = labelApi;
</script>

<template>
  <div v-bind="tickPart" :ref="tickPart.ref" style="top: 0; bottom: 0; width: 1px;" />
  <span v-if="tick.major" v-bind="label" :ref="label.ref">{{ tick.label }}</span>
</template>

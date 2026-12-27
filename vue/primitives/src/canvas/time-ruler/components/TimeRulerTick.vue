<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Tick } from '../../../internal/scale';

/**
 * Single positioned decorative gridline of a `TimeRulerRoot`.
 */
export interface TimeRulerTickProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The tick to render. */
  tick: Tick;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimeRulerTick } from '../composables/useTimeRuler';

const props = withDefaults(defineProps<TimeRulerTickProps>(), {
  as: 'div',
});

const api = useTimeRulerTick({
  tick: () => props.tick,
});

defineExpose({ element: api.element });

const { tick: currentTick, parts: { tick: tickPart } } = api;

defineSlots<{
  default?: (props: { props: typeof tickPart.value; tick: Tick }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="tickPart">
    <slot :props="tickPart" :tick="currentTick" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="tickPart" :ref="tickPart.ref">
    <slot :props="tickPart" :tick="currentTick" />
  </div>
  <component :is="as" v-else v-bind="tickPart" :ref="tickPart.ref">
    <slot :props="tickPart" :tick="currentTick" />
  </component>
</template>

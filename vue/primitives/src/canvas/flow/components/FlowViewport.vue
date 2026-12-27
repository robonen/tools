<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * The single transformed layer (`transform-origin: 0 0`). Every node and the
 * shared edge `<svg>` live inside it, so pan/zoom is one GPU-composited
 * `transform`. `will-change: transform` is toggled on ONLY while interacting.
 */
export interface FlowViewportProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowViewport } from '../composables/useFlowParts';

withDefaults(defineProps<FlowViewportProps>(), {
  as: 'div',
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();

const api = useFlowViewport();
defineExpose({ element: api.element });
const { parts: { viewport } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </div>
  <component :is="as" v-else v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </component>
</template>

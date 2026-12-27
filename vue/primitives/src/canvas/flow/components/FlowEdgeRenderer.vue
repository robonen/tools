<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { FlowEdgeSlotProps } from '../composables/types';

/**
 * The single shared `<svg>` for all edges, living inside `FlowViewport` so edge
 * coordinates are plain flow-space numbers. Markers are deduped into one `<defs>`.
 */
export interface FlowEdgeRendererProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  edgeTypes?: Record<string, Component>;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowEdgeRenderer } from '../composables/useFlowParts';
import FlowConnectionLine from './FlowConnectionLine.vue';
import FlowEdgeItem from './FlowEdgeItem.vue';

withDefaults(defineProps<FlowEdgeRendererProps>(), {
  as: 'svg',
  edgeTypes: undefined,
});

type FlowEdgeRendererSlots = Record<`edge-${string}`, ((props: FlowEdgeSlotProps) => unknown) | undefined> & {
  edge?: (props: FlowEdgeSlotProps) => unknown;
  defs?: () => unknown;
  'connection-line'?: (props: Record<string, unknown>) => unknown;
};

const slots = defineSlots<FlowEdgeRendererSlots>();
const edgeSlotNames = computed(() =>
  (Object.keys(slots) as Array<keyof FlowEdgeRendererSlots>)
    .filter((n): n is 'edge' | `edge-${string}` => n !== 'defs' && n !== 'connection-line'));

const api = useFlowEdgeRenderer();
defineExpose({ element: api.element });
const { markers, visibleEdgeIds, parts: { svg } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="svg">
    <slot name="defs" />
  </TemplateMerge>
  <svg v-else-if="as === 'svg'" v-bind="svg" :ref="svg.ref">
    <defs>
      <marker
        v-for="{ id, marker } in markers"
        :id="id"
        :key="id"
        viewBox="-10 -10 20 20"
        :markerWidth="marker.width ?? 12"
        :markerHeight="marker.height ?? 12"
        :markerUnits="marker.markerUnits ?? 'strokeWidth'"
        :orient="marker.orient ?? 'auto-start-reverse'"
        refX="0"
        refY="0"
      >
        <polyline
          :stroke="marker.color ?? 'currentColor'"
          :fill="marker.type === 'arrowclosed' ? (marker.color ?? 'currentColor') : 'none'"
          :stroke-width="marker.strokeWidth ?? 1"
          stroke-linecap="round"
          stroke-linejoin="round"
          :points="marker.type === 'arrowclosed' ? '-5,-4 0,0 -5,4 -5,-4' : '-5,-4 0,0 -5,4'"
        />
      </marker>
      <slot name="defs" />
    </defs>

    <FlowEdgeItem
      v-for="id in visibleEdgeIds"
      :id="id"
      :key="id"
      :edge-types="edgeTypes"
    >
      <template
        v-for="name in edgeSlotNames"
        :key="name"
        #[name]="sp"
      >
        <slot
          :name="name"
          v-bind="sp ?? ({} as FlowEdgeSlotProps)"
        />
      </template>
    </FlowEdgeItem>

    <FlowConnectionLine>
      <template
        v-if="slots['connection-line']"
        #default="sp"
      >
        <slot
          name="connection-line"
          v-bind="sp ?? {}"
        />
      </template>
    </FlowConnectionLine>
  </svg>
  <component :is="as" v-else v-bind="svg" :ref="svg.ref">
    <defs>
      <slot name="defs" />
    </defs>
  </component>
</template>

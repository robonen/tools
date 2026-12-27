<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * One flow edge item. Reads only its own entry from `edgeLookup`, resolves
 * endpoints from the source/target nodes' measured handle bounds, picks the path
 * builder by `edge.type`, and renders a visible path plus a transparent fat
 * interaction path and optional label.
 */
export interface FlowEdgeItemProps extends PrimitiveProps, /* @vue-ignore */ Omit<PrimitiveAttributes, 'id'> {
  /** Edge id; matches the render key. */
  id: string;
  /** Component map keyed by `edge.type`. */
  edgeTypes?: Record<string, Component>;
}
</script>

<script setup lang="ts">
import type { FlowEdgeSlotProps } from '../composables/types';
import { computed } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowEdgeItem } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowEdgeItemProps>(), {
  as: 'g',
  edgeTypes: undefined,
});

type FlowEdgeItemSlots = Record<`edge-${string}`, ((slotProps: FlowEdgeSlotProps) => unknown) | undefined> & {
  edge?: (slotProps: FlowEdgeSlotProps) => unknown;
};

const slots = defineSlots<FlowEdgeItemSlots>();

const api = useFlowEdgeItem({
  id: () => props.id,
});

const slotName = computed<'edge' | `edge-${string}` | null>(() => {
  const key = `edge-${api.resolvedType.value}` as const;
  if (slots[key])
    return key;
  if (slots.edge)
    return 'edge';
  return null;
});

const TypeComponent = computed(() => props.edgeTypes?.[api.resolvedType.value]);

defineExpose({ element: api.element });
const {
  edge,
  hasEndpoints,
  slotProps,
  parts: { group, visiblePath, interactionPath, label },
} = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template' && hasEndpoints" :part="group">
    <slot
      v-if="slotName"
      :name="slotName"
      v-bind="slotProps"
    />
  </TemplateMerge>
  <g v-else-if="as === 'g' && hasEndpoints" v-bind="group" :ref="group.ref">
    <slot
      v-if="slotName"
      :name="slotName"
      v-bind="slotProps"
    />
    <component
      :is="TypeComponent"
      v-else-if="TypeComponent"
      v-bind="slotProps"
    />
    <template v-else>
      <path v-bind="visiblePath" />
      <path v-bind="interactionPath" />
      <text v-if="edge?.label" v-bind="label">{{ edge.label }}</text>
    </template>
  </g>
  <component :is="as" v-else-if="as !== 'g' && as !== 'template' && hasEndpoints" v-bind="group" :ref="group.ref">
    <slot
      v-if="slotName"
      :name="slotName"
      v-bind="slotProps"
    />
  </component>
</template>

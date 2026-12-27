<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * One flow node item. Reads only its own entry from `nodeLookup`, positions
 * itself with a plain `translate(x, y)` in flow space, measures once via
 * `ResizeObserver`, wires drag (`will-change` only while dragging), and
 * provides `FlowNodeContext` to handles, resizer, and toolbar.
 */
export interface FlowNodeItemProps extends PrimitiveProps, /* @vue-ignore */ Omit<PrimitiveAttributes, 'id'> {
  /** Node id; matches the render key. */
  id: string;
  /** Component map keyed by `node.type`. */
  nodeTypes?: Record<string, Component>;
}
</script>

<script setup lang="ts">
import type { FlowNodeSlotProps } from '../composables/types';
import { computed } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowNodeItem } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowNodeItemProps>(), {
  as: 'div',
  nodeTypes: undefined,
});

type FlowNodeItemSlots = Record<`node-${string}`, ((slotProps: FlowNodeSlotProps) => unknown) | undefined> & {
  node?: (slotProps: FlowNodeSlotProps) => unknown;
};

const slots = defineSlots<FlowNodeItemSlots>();

const api = useFlowNodeItem({
  id: () => props.id,
});

const slotName = computed<'node' | `node-${string}` | null>(() => {
  const key = `node-${api.resolvedType.value}` as const;
  if (slots[key])
    return key;
  if (slots.node)
    return 'node';
  return null;
});

const TypeComponent = computed(() => props.nodeTypes?.[api.resolvedType.value]);

defineExpose({ element: api.element });
const { slotProps, parts: { node: nodePart } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="nodePart">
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
    <slot
      v-else
      name="node-default"
      v-bind="slotProps"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="nodePart" :ref="nodePart.ref">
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
    <slot
      v-else
      name="node-default"
      v-bind="slotProps"
    />
  </div>
  <component :is="as" v-else v-bind="nodePart" :ref="nodePart.ref">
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
    <slot
      v-else
      name="node-default"
      v-bind="slotProps"
    />
  </component>
</template>

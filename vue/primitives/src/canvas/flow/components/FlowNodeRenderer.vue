<script lang="ts">
import type { Component } from 'vue';
import type { FlowNodeSlotProps } from '../composables/types';

/**
 * Iterates visible node ids and renders one `FlowNodeItem` per id, keyed by id
 * so virtualization re-inclusion patches in place. Forwards `#node-<type>`
 * slots and the `nodeTypes` component map down to each node.
 */
export interface FlowNodeRendererProps {
  nodeTypes?: Record<string, Component>;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useFlowContext } from '../composables/context';
import FlowNodeItem from './FlowNodeItem.vue';

defineOptions({ inheritAttrs: false });
defineProps<FlowNodeRendererProps>();

type FlowNodeRendererSlots = Record<`node-${string}`, ((props: FlowNodeSlotProps) => unknown) | undefined> & {
  node?: (props: FlowNodeSlotProps) => unknown;
};

const slots = defineSlots<FlowNodeRendererSlots>();
const ctx = useFlowContext();
const slotNames = computed(() => Object.keys(slots) as Array<keyof FlowNodeRendererSlots>);
</script>

<template>
  <FlowNodeItem
    v-for="id in ctx.visibleNodeIds.value"
    :id="id"
    :key="id"
    :node-types="nodeTypes"
  >
    <template
      v-for="name in slotNames"
      :key="name"
      #[name]="sp"
    >
      <slot
        :name="name"
        v-bind="sp ?? ({} as FlowNodeSlotProps)"
      />
    </template>
  </FlowNodeItem>
</template>

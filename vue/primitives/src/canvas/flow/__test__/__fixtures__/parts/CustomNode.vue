<script setup lang="ts">
import { useFlowHandle, useFlowNodeItem } from '../../../index';

const props = defineProps<{
  nodeId: string;
}>();

const nodeApi = useFlowNodeItem({ id: () => props.nodeId });
const sourceHandle = useFlowHandle({ nodeContext: nodeApi.context, type: 'source', position: 'right', id: 'out' });
const targetHandle = useFlowHandle({ nodeContext: nodeApi.context, type: 'target', position: 'left', id: 'in' });
const { slotProps, parts: { node: nodePart } } = nodeApi;
const { parts: { handle: sourcePart } } = sourceHandle;
const { parts: { handle: targetPart } } = targetHandle;
</script>

<template>
  <div v-bind="nodePart" :ref="nodePart.ref">
    <div class="node-body" :style="{ width: '80px', height: '36px' }">
      {{ (slotProps.data as { label?: string } | undefined)?.label ?? slotProps.id }}
    </div>
    <div v-bind="targetPart" :ref="targetPart.ref" :style="[targetPart.style, { width: '10px', height: '10px' }]" />
    <div v-bind="sourcePart" :ref="sourcePart.ref" :style="[sourcePart.style, { width: '10px', height: '10px' }]" />
  </div>
</template>

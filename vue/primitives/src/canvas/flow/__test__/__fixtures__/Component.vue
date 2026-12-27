<script setup lang="ts">
import type { FlowEdge, FlowNode, NodeChange, Viewport } from '../../index';
import { shallowRef, useTemplateRef } from 'vue';
import {
  FlowBackground,
  FlowControls,
  FlowHandle,
  FlowMiniMap,
  FlowPanel,
  FlowRoot,
} from '../../index';

withDefaults(defineProps<{
  defaultNodes?: FlowNode[];
  defaultEdges?: FlowEdge[];
  defaultViewport?: Viewport;
  interactive?: boolean;
  ariaLabel?: string;
}>(), {
  defaultNodes: () => [
    { id: 'a', position: { x: 20, y: 20 }, data: { label: 'Source' } },
    { id: 'b', position: { x: 220, y: 80 }, data: { label: 'Sink' } },
  ],
  defaultEdges: () => [
    { id: 'e1', source: 'a', target: 'b', type: 'straight', label: 'flow' },
  ],
  defaultViewport: () => ({ x: 0, y: 0, zoom: 1 }),
  interactive: true,
  ariaLabel: 'Workflow graph',
});

const lastChange = shallowRef('idle');
const flowRef = useTemplateRef<InstanceType<typeof FlowRoot>>('flowRef');

function onNodesChange(changes: NodeChange[]) {
  const first = changes[0];
  if (first)
    lastChange.value = `${first.type}:${'id' in first ? first.id : 'add'}`;
}

defineExpose({
  get element() {
    return flowRef.value?.element ?? null;
  },
});
</script>

<template>
  <div :style="{ width: '640px', height: '420px' }">
    <FlowRoot
      ref="flowRef"
      :default-nodes="defaultNodes"
      :default-edges="defaultEdges"
      :default-viewport="defaultViewport"
      :interactive="interactive"
      :aria-label="ariaLabel"
      @nodes-change="onNodesChange"
    >
      <template #node-default="{ id, data }">
        <div class="node-body" :style="{ width: '80px', height: '36px' }">
          {{ (data as { label?: string } | undefined)?.label ?? id }}
        </div>
        <FlowHandle type="target" position="left" id="in" :style="{ width: '10px', height: '10px' }" />
        <FlowHandle type="source" position="right" id="out" :style="{ width: '10px', height: '10px' }" />
      </template>

      <FlowBackground variant="dots" />
      <FlowControls aria-label="Graph controls" />
      <FlowMiniMap aria-label="Graph overview" />
      <FlowPanel position="top-right">
        <span data-last-change="">{{ lastChange }}</span>
      </FlowPanel>
    </FlowRoot>
  </div>
</template>

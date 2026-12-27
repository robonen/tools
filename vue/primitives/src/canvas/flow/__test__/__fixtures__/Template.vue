<script setup lang="ts">
import type { FlowEdge, FlowNode, NodeChange, Viewport } from '../../index';
import { shallowRef, useTemplateRef } from 'vue';
import {
  FlowBackground,
  FlowControls,
  FlowEdgeRenderer,
  FlowHandle,
  FlowMiniMap,
  FlowNodeRenderer,
  FlowPanel,
  FlowRoot,
  FlowViewport,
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
      v-slot="{ props: rootProps }"
      as="template"
      :default-nodes="defaultNodes"
      :default-edges="defaultEdges"
      :default-viewport="defaultViewport"
      :interactive="interactive"
      :aria-label="ariaLabel"
      @nodes-change="onNodesChange"
    >
      <div class="mine-flow-root" v-bind="rootProps" :ref="rootProps.ref">
        <FlowViewport v-slot="{ props: vpProps }" as="template">
          <div class="mine-flow-viewport" v-bind="vpProps" :ref="vpProps.ref">
            <FlowEdgeRenderer />
            <FlowNodeRenderer>
              <template #node-default="{ id, data }">
                <div class="node-body" :style="{ width: '80px', height: '36px' }">
                  {{ (data as { label?: string } | undefined)?.label ?? id }}
                </div>
                <FlowHandle v-slot="{ props: handleProps }" as="template" type="target" position="left" id="in">
                  <div
                    class="mine-flow-handle"
                    v-bind="handleProps"
                    :ref="handleProps.ref"
                    :style="[handleProps.style, { width: '10px', height: '10px' }]"
                  />
                </FlowHandle>
                <FlowHandle type="source" position="right" id="out" :style="{ width: '10px', height: '10px' }" />
              </template>
            </FlowNodeRenderer>
          </div>
        </FlowViewport>

        <FlowBackground variant="dots" />
        <FlowControls v-slot="{ props: controlsProps }" as="template" aria-label="Graph controls">
          <div class="mine-flow-controls" v-bind="controlsProps" :ref="controlsProps.ref">
            <button type="button" data-flow-control="zoom-in" aria-label="Zoom in" @click="flowRef?.zoomIn()">
              +
            </button>
          </div>
        </FlowControls>
        <FlowMiniMap aria-label="Graph overview" />
        <FlowPanel v-slot="{ props: panelProps }" as="template" position="top-right">
          <div class="mine-flow-panel" v-bind="panelProps" :ref="panelProps.ref">
            <span data-last-change="">{{ lastChange }}</span>
          </div>
        </FlowPanel>
      </div>
    </FlowRoot>
  </div>
</template>

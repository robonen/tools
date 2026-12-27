<script setup lang="ts">
import type { FlowEdge, FlowNode, NodeChange, Viewport } from '../../index';
import { shallowRef } from 'vue';
import {
  FlowEdgeItem,
  useFlowBackground,
  useFlowControls,
  useFlowEdgeRenderer,
  useFlowMiniMap,
  useFlowPanel,
  useFlowRoot,
  useFlowViewport,
} from '../../index';
import CustomNode from './parts/CustomNode.vue';

const props = withDefaults(defineProps<{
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

const flow = useFlowRoot({
  defaultNodes: () => props.defaultNodes,
  defaultEdges: () => props.defaultEdges,
  defaultViewport: () => props.defaultViewport,
  interactive: () => props.interactive,
  ariaLabel: () => props.ariaLabel,
  onNodesChange: (changes: NodeChange[]) => {
    const first = changes[0];
    if (first)
      lastChange.value = `${first.type}:${'id' in first ? first.id : 'add'}`;
  },
});

const vpApi = useFlowViewport(flow.context);
const edgesApi = useFlowEdgeRenderer(flow.context);
const bgApi = useFlowBackground({ context: flow.context, variant: 'dots' });
const controlsApi = useFlowControls({ context: flow.context, ariaLabel: 'Graph controls' });
const minimapApi = useFlowMiniMap({ context: flow.context, ariaLabel: 'Graph overview' });
const panelApi = useFlowPanel({ position: 'top-right' });

defineExpose({ element: flow.element });

const {
  visibleNodeIds,
  marquee: marqueeRect,
  parts: { root, marquee: marqueePart, status: statusPart },
} = flow;
const { parts: { viewport } } = vpApi;
const { visibleEdgeIds, parts: { svg: edgeSvg } } = edgesApi;
const { patternId, scaled, parts: { svg: bgSvg } } = bgApi;
const { parts: { root: controlsRoot, zoomInButton, zoomOutButton, fitViewButton } } = controlsApi;
const { nodes: mapNodes, parts: { root: minimapRoot, svg: minimapSvg, mask: minimapMask } } = minimapApi;
const { parts: { panel: topPanel } } = panelApi;
</script>

<template>
  <div :style="{ width: '640px', height: '420px' }">
    <div v-bind="root" :ref="root.ref">
      <div v-bind="viewport" :ref="viewport.ref">
        <svg v-bind="edgeSvg" :ref="edgeSvg.ref">
          <FlowEdgeItem
            v-for="id in visibleEdgeIds"
            :id="id"
            :key="id"
          />
        </svg>
        <CustomNode
          v-for="id in visibleNodeIds"
          :key="id"
          :node-id="id"
        />
      </div>

      <svg v-bind="bgSvg" :ref="bgSvg.ref">
        <pattern
          :id="patternId"
          :x="scaled.x"
          :y="scaled.y"
          :width="scaled.w"
          :height="scaled.h"
          patternUnits="userSpaceOnUse"
        >
          <circle :cx="scaled.w / 2" :cy="scaled.h / 2" :r="scaled.s" fill="currentColor" />
        </pattern>
        <rect x="0" y="0" width="100%" height="100%" :fill="`url(#${patternId})`" />
      </svg>

      <div v-bind="controlsRoot" :ref="controlsRoot.ref">
        <button v-bind="zoomInButton">
          +
        </button>
        <button v-bind="zoomOutButton">
          −
        </button>
        <button v-bind="fitViewButton">
          ⊡
        </button>
      </div>

      <div v-bind="minimapRoot" :ref="minimapRoot.ref">
        <svg v-bind="minimapSvg" :ref="minimapSvg.ref">
          <rect
            v-for="n in mapNodes"
            :key="n.id"
            data-flow-minimap-node=""
            :data-id="n.id"
            :data-selected="n.selected ? '' : undefined"
            :x="n.x"
            :y="n.y"
            :width="n.width"
            :height="n.height"
            fill="currentColor"
          />
          <rect v-bind="minimapMask" />
        </svg>
      </div>

      <div v-bind="topPanel" :ref="topPanel.ref">
        <span data-last-change="">{{ lastChange }}</span>
      </div>

      <div v-if="marqueeRect" v-bind="marqueePart" />
      <span v-bind="statusPart" />
    </div>
  </div>
</template>

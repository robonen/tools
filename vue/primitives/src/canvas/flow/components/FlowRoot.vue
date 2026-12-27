<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  Connection,
  ConnectionMode,
  EdgeChange,
  FlowEdge,
  FlowEdgeSlotProps,
  FlowNode,
  FlowNodeSlotProps,
  HandleType,
  IsValidConnection,
  NodeChange,
  SelectionMode,
  Viewport,
} from '../composables/types';
import type { FitViewParams } from '../composables/useViewportApi';

/**
 * Root of the headless flow canvas. Owns node/edge/viewport state (two-way via
 * `v-model:nodes` / `v-model:edges` / `v-model:viewport`, or uncontrolled via
 * `defaultNodes` / `defaultEdges` / `defaultViewport`), reconciles the public
 * arrays into internal `shallowRef` Maps for O(1) reads, and provides
 * `FlowContext` to every part. Renders as a single-root pane container hosting
 * `FlowViewport → (edges, nodes)` plus the default slot for chrome
 * (`FlowBackground` / `FlowControls` / `FlowMiniMap` / `FlowPanel`).
 */
export interface FlowRootProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled nodes (`v-model:nodes`). */
  nodes?: FlowNode[];
  /** Uncontrolled initial nodes. */
  defaultNodes?: FlowNode[];
  /** Controlled edges (`v-model:edges`). */
  edges?: FlowEdge[];
  /** Uncontrolled initial edges. */
  defaultEdges?: FlowEdge[];
  /** Controlled viewport (`v-model:viewport`). */
  viewport?: Viewport;
  /** Uncontrolled initial viewport. @default { x: 0, y: 0, zoom: 1 } */
  defaultViewport?: Viewport;
  /** Minimum zoom level. @default 0.5 */
  minZoom?: number;
  /** Maximum zoom level. @default 2 */
  maxZoom?: number;
  /** Global drag enable (per-node `draggable` overrides). @default true */
  nodesDraggable?: boolean;
  /** Global connect enable (per-node `connectable` overrides). @default true */
  nodesConnectable?: boolean;
  /** Global selection enable. @default true */
  elementsSelectable?: boolean;
  /** Snap dragged nodes to a grid. @default false */
  snapToGrid?: boolean;
  /** Grid spacing `[x, y]` for `snapToGrid`. @default [15, 15] */
  snapGrid?: [number, number];
  /** Connection validity model. @default 'strict' */
  connectionMode?: ConnectionMode;
  /** Pixel radius for snapping a connection to a nearby handle. @default 20 */
  connectionRadius?: number;
  /** Marquee inclusion rule. @default 'partial' */
  selectionMode?: SelectionMode;
  /** Raise z-index of selected nodes. @default true */
  elevateNodesOnSelect?: boolean;
  /** Component map keyed by `node.type`. Define module-level, never inline. */
  nodeTypes?: Record<string, Component>;
  /** Component map keyed by `edge.type`. */
  edgeTypes?: Record<string, Component>;
  /** Default edge type when an edge has none. @default 'default' */
  defaultEdgeType?: string;
  /** Master interactivity switch (lock). @default true */
  interactive?: boolean;
  /** Disable the keyboard a11y layer + `role=application`. @default false */
  disableKeyboardA11y?: boolean;
  /** Global connection validator. */
  isValidConnection?: IsValidConnection;
  /** Cull nodes/edges outside the viewport — for large graphs. @default false */
  onlyRenderVisibleElements?: boolean;
  /** Frame the whole graph once after the initial nodes are measured. @default false */
  fitViewOnMount?: boolean | FitViewParams;
  /** Extra px kept rendered around the viewport when virtualizing. @default 200 */
  virtualizationBuffer?: number;
  /** Drag the empty pane to pan. @default true */
  panOnDrag?: boolean;
  /** Wheel scroll pans instead of zooms. @default false */
  panOnScroll?: boolean;
  /** Wheel scroll zooms toward the pointer. @default true */
  zoomOnScroll?: boolean;
  /** Trackpad pinch zooms. @default true */
  zoomOnPinch?: boolean;
  /** Double-click zooms in. @default true */
  zoomOnDoubleClick?: boolean;
  /** Render a bare root wrapper when composing `FlowPane` manually. @default false */
  bare?: boolean;
  /** Accessible label for the flow canvas. @default 'Flow canvas' */
  ariaLabel?: string;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
}

export interface FlowRootEmits {
  'update:nodes': [nodes: FlowNode[]];
  'update:edges': [edges: FlowEdge[]];
  'update:viewport': [viewport: Viewport];
  nodesChange: [changes: NodeChange[]];
  edgesChange: [changes: EdgeChange[]];
  connect: [connection: Connection];
  connectStart: [payload: { nodeId: string; handleId: string | null; handleType: HandleType }];
  connectEnd: [];
  nodeDragStop: [ids: string[]];
  selectionChange: [selection: { nodes: string[]; edges: string[] }];
  paneClick: [event: PointerEvent];
  nodeClick: [id: string, event: PointerEvent];
  nodeDoubleClick: [id: string, event: PointerEvent];
  edgeClick: [id: string, event: PointerEvent];
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowRoot } from '../composables/useFlowRoot';
import FlowEdgeRenderer from './FlowEdgeRenderer.vue';
import FlowNodeRenderer from './FlowNodeRenderer.vue';
import FlowViewport from './FlowViewport.vue';

const props = withDefaults(defineProps<FlowRootProps>(), {
  as: 'div',
  nodes: undefined,
  defaultNodes: undefined,
  edges: undefined,
  defaultEdges: undefined,
  viewport: undefined,
  defaultViewport: undefined,
  minZoom: 0.5,
  maxZoom: 2,
  nodesDraggable: true,
  nodesConnectable: true,
  elementsSelectable: true,
  snapToGrid: false,
  snapGrid: () => [15, 15],
  connectionMode: 'strict',
  connectionRadius: 20,
  selectionMode: 'partial',
  elevateNodesOnSelect: true,
  defaultEdgeType: 'default',
  interactive: true,
  disableKeyboardA11y: false,
  onlyRenderVisibleElements: false,
  fitViewOnMount: false,
  virtualizationBuffer: 200,
  panOnDrag: true,
  panOnScroll: false,
  zoomOnScroll: true,
  zoomOnPinch: true,
  zoomOnDoubleClick: true,
  bare: false,
  ariaLabel: undefined,
  agent: true,
});

const emit = defineEmits<FlowRootEmits>();

type FlowRootSlots = {
  [name: `node-${string}`]: ((slotProps: FlowNodeSlotProps) => unknown) | undefined;
  [name: `edge-${string}`]: ((slotProps: FlowEdgeSlotProps) => unknown) | undefined;
} & {
  node?: (slotProps: FlowNodeSlotProps) => unknown;
  edge?: (slotProps: FlowEdgeSlotProps) => unknown;
  'connection-line'?: (slotProps: Record<string, unknown>) => unknown;
  defs?: () => unknown;
  'a11y-status'?: () => unknown;
  default?: (slotProps: { props: PartBindings }) => unknown;
};

const slots = defineSlots<FlowRootSlots>();
const attrs = useAttrs();

const api = useFlowRoot({
  nodes: () => props.nodes,
  defaultNodes: () => props.defaultNodes,
  onUpdateNodes: next => emit('update:nodes', next),
  edges: () => props.edges,
  defaultEdges: () => props.defaultEdges,
  onUpdateEdges: next => emit('update:edges', next),
  viewport: () => props.viewport,
  defaultViewport: () => props.defaultViewport,
  onUpdateViewport: next => emit('update:viewport', next),
  viewportControlled: () => props.viewport !== undefined || props.defaultViewport !== undefined,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  nodesDraggable: () => props.nodesDraggable,
  nodesConnectable: () => props.nodesConnectable,
  elementsSelectable: () => props.elementsSelectable,
  snapToGrid: () => props.snapToGrid,
  snapGrid: () => props.snapGrid,
  connectionMode: () => props.connectionMode,
  connectionRadius: () => props.connectionRadius,
  selectionMode: () => props.selectionMode,
  elevateNodesOnSelect: () => props.elevateNodesOnSelect,
  defaultEdgeType: () => props.defaultEdgeType,
  interactive: () => props.interactive,
  disableKeyboardA11y: () => props.disableKeyboardA11y,
  isValidConnection: props.isValidConnection,
  onlyRenderVisibleElements: () => props.onlyRenderVisibleElements,
  fitViewOnMount: () => props.fitViewOnMount,
  virtualizationBuffer: () => props.virtualizationBuffer,
  panOnDrag: () => props.panOnDrag,
  panOnScroll: () => props.panOnScroll,
  zoomOnScroll: () => props.zoomOnScroll,
  zoomOnPinch: () => props.zoomOnPinch,
  zoomOnDoubleClick: () => props.zoomOnDoubleClick,
  bare: () => props.bare,
  labelled: () => Boolean(props.ariaLabel || attrs['aria-label'] || attrs['aria-labelledby']),
  ariaLabel: () => props.ariaLabel ?? (typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined),
  agent: props.agent,
  onNodesChange: changes => emit('nodesChange', changes),
  onEdgesChange: changes => emit('edgesChange', changes),
  onConnect: conn => emit('connect', conn),
  onConnectStart: payload => emit('connectStart', payload),
  onConnectEnd: () => emit('connectEnd'),
  onNodeDragStop: ids => emit('nodeDragStop', ids),
  onSelectionChange: sel => emit('selectionChange', sel),
  onPaneClick: event => emit('paneClick', event),
  onNodeClick: (id, event) => emit('nodeClick', id, event),
  onNodeDoubleClick: (id, event) => emit('nodeDoubleClick', id, event),
  onEdgeClick: (id, event) => emit('edgeClick', id, event),
});

type ForwardedNodeSlot = 'node' | `node-${string}`;
type ForwardedEdgeSlot = 'edge' | `edge-${string}` | 'defs' | 'connection-line';

const isNodeSlot = (name: string): name is ForwardedNodeSlot =>
  name === 'node' || name.startsWith('node-');
const isEdgeSlot = (name: string): name is ForwardedEdgeSlot =>
  name === 'edge' || name.startsWith('edge-') || name === 'defs' || name === 'connection-line';

const nodeSlotNames = computed(() => Object.keys(slots).filter(isNodeSlot));
const edgeSlotNames = computed(() => Object.keys(slots).filter(isEdgeSlot));

defineExpose({
  element: api.element,
  getViewport: api.getViewport,
  setViewport: api.setViewport,
  zoomIn: api.zoomIn,
  zoomOut: api.zoomOut,
  zoomTo: api.zoomTo,
  fitView: api.fitView,
  screenToFlowPosition: api.screenToFlowPosition,
  flowToScreenPosition: api.flowToScreenPosition,
  getNodes: api.getNodes,
  getNode: api.getNode,
  getEdges: api.getEdges,
  getEdge: api.getEdge,
  viewport: api.viewport,
  nodes: api.nodes,
  edges: api.edges,
  selection: api.selection,
  selectNode: api.selectNode,
  selectEdge: api.selectEdge,
  setSelection: api.setSelection,
  clearSelection: api.clearSelection,
  removeSelected: api.removeSelected,
});

const {
  marquee: marqueeRect,
  parts: { root, marquee: marqueePart, status: statusPart },
} = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot v-if="bare" :props="root" />
    <template v-else>
      <FlowViewport>
        <FlowEdgeRenderer :edge-types="edgeTypes">
          <template
            v-for="name in edgeSlotNames"
            :key="name"
            #[name]="sp"
          >
            <slot
              :name="name"
              v-bind="(sp as Record<string, unknown> | undefined) ?? {}"
            />
          </template>
        </FlowEdgeRenderer>

        <FlowNodeRenderer :node-types="nodeTypes">
          <template
            v-for="name in nodeSlotNames"
            :key="name"
            #[name]="sp"
          >
            <slot
              :name="name"
              v-bind="sp ?? {}"
            />
          </template>
        </FlowNodeRenderer>
      </FlowViewport>

      <slot :props="root" />

      <div v-if="marqueeRect" v-bind="marqueePart" />
      <span v-bind="statusPart">
        <slot name="a11y-status" />
      </span>
    </template>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot v-if="bare" :props="root" />
    <template v-else>
      <FlowViewport>
        <FlowEdgeRenderer :edge-types="edgeTypes">
          <template
            v-for="name in edgeSlotNames"
            :key="name"
            #[name]="sp"
          >
            <slot
              :name="name"
              v-bind="(sp as Record<string, unknown> | undefined) ?? {}"
            />
          </template>
        </FlowEdgeRenderer>

        <FlowNodeRenderer :node-types="nodeTypes">
          <template
            v-for="name in nodeSlotNames"
            :key="name"
            #[name]="sp"
          >
            <slot
              :name="name"
              v-bind="sp ?? {}"
            />
          </template>
        </FlowNodeRenderer>
      </FlowViewport>

      <slot :props="root" />

      <div v-if="marqueeRect" v-bind="marqueePart" />
      <span v-bind="statusPart">
        <slot name="a11y-status" />
      </span>
    </template>
  </component>
</template>

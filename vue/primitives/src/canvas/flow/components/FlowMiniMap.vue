<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { FlowPanelPosition } from '../composables/types';

/**
 * A scaled overview of the graph with a viewport indicator. Auto-frames all
 * nodes plus the current viewport, draws a `<rect>` per node, and recenters the
 * viewport on click when `pannable`.
 */
export interface FlowMiniMapProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Panel anchor. @default 'bottom-right' */
  position?: FlowPanelPosition;
  /** Map width in px. @default 200 */
  width?: number;
  /** Map height in px. @default 150 */
  height?: number;
  /** Click the map to recenter the viewport. @default true */
  pannable?: boolean;
  /** Accessible label. @default 'Mini map' */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowMiniMap } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowMiniMapProps>(), {
  as: 'div',
  position: 'bottom-right',
  width: 200,
  height: 150,
  pannable: true,
  ariaLabel: 'Mini map',
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();

const api = useFlowMiniMap({
  position: () => props.position,
  width: () => props.width,
  height: () => props.height,
  pannable: () => props.pannable,
  ariaLabel: () => props.ariaLabel,
});

defineExpose({ element: api.element });
const { nodes: mapNodes, parts: { root, svg, mask } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <svg v-bind="svg" :ref="svg.ref">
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
      <rect v-bind="mask" />
    </svg>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <svg v-bind="svg" :ref="svg.ref">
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
      <rect v-bind="mask" />
    </svg>
  </component>
</template>

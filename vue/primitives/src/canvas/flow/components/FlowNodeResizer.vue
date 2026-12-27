<script lang="ts">
/**
 * In-node resize handles (8 control points). Placed inside a custom node, it
 * resizes that node by writing explicit `width`/`height` (and `position` for
 * top/left edges). Deltas are converted to flow space (`/zoom`), clamped to
 * min/max, and committed through `updateNode`.
 */
export interface FlowNodeResizerProps {
  /** Minimum width in flow units. @default 10 */
  minWidth?: number;
  /** Maximum width in flow units. @default Infinity */
  maxWidth?: number;
  /** Minimum height in flow units. @default 10 */
  minHeight?: number;
  /** Maximum height in flow units. @default Infinity */
  maxHeight?: number;
  /** Keep the node's aspect ratio while resizing. @default false */
  keepAspectRatio?: boolean;
}
</script>

<script setup lang="ts">
import { useFlowNodeResizer } from '../composables/useFlowParts';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FlowNodeResizerProps>(), {
  minWidth: 10,
  maxWidth: Number.POSITIVE_INFINITY,
  minHeight: 10,
  maxHeight: Number.POSITIVE_INFINITY,
  keepAspectRatio: false,
});

defineSlots<{
  default?: (props: { position: string }) => unknown;
}>();

const { controls, onPointerdown } = useFlowNodeResizer({
  minWidth: () => props.minWidth,
  maxWidth: () => props.maxWidth,
  minHeight: () => props.minHeight,
  maxHeight: () => props.maxHeight,
  keepAspectRatio: () => props.keepAspectRatio,
});
</script>

<template>
  <div
    v-for="c in controls"
    :key="c.position"
    class="nodrag"
    data-flow-resize-handle=""
    :data-position="c.position"
    :style="c.style"
    @pointerdown="onPointerdown($event, c)"
  >
    <slot :position="c.position" />
  </div>
</template>

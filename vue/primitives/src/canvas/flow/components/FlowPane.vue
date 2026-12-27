<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * The interaction surface for custom headless `FlowRoot` (`:bare="true"`)
 * compositions. Clips the canvas (`overflow:hidden`), disables native touch
 * gestures (`touch-action:none`), reports its bounding rect into the context as
 * the screen origin for coordinate math, and hosts pan-zoom, marquee, connection,
 * and keyboard layers.
 */
export interface FlowPaneProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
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
  /** Accessible label override. @default 'Flow canvas' */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowPane } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowPaneProps>(), {
  as: 'div',
  panOnDrag: true,
  panOnScroll: false,
  zoomOnScroll: true,
  zoomOnPinch: true,
  zoomOnDoubleClick: true,
  ariaLabel: undefined,
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
  'a11y-status'?: () => unknown;
}>();

const attrs = useAttrs();

const api = useFlowPane({
  panOnDrag: () => props.panOnDrag,
  panOnScroll: () => props.panOnScroll,
  zoomOnScroll: () => props.zoomOnScroll,
  zoomOnPinch: () => props.zoomOnPinch,
  zoomOnDoubleClick: () => props.zoomOnDoubleClick,
  labelled: () => Boolean(props.ariaLabel || attrs['aria-label'] || attrs['aria-labelledby']),
  ariaLabel: () => props.ariaLabel ?? (typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined),
});

defineExpose({ element: api.element });
const {
  marquee: marqueeRect,
  parts: { pane, marquee: marqueePart, status },
} = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="pane">
    <slot :props="pane" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="pane" :ref="pane.ref">
    <slot :props="pane" />
    <div v-if="marqueeRect" v-bind="marqueePart" />
    <span v-bind="status">
      <slot name="a11y-status" />
    </span>
  </div>
  <component :is="as" v-else v-bind="pane" :ref="pane.ref">
    <slot :props="pane" />
    <div v-if="marqueeRect" v-bind="marqueePart" />
    <span v-bind="status">
      <slot name="a11y-status" />
    </span>
  </component>
</template>

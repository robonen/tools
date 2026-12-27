<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { FlowPanelPosition } from '../composables/types';

/**
 * Zoom-in / zoom-out / fit-view button cluster anchored inside the flow pane.
 */
export interface FlowControlsProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Panel anchor. @default 'bottom-left' */
  position?: FlowPanelPosition;
  /** Accessible group label. @default 'Flow controls' */
  ariaLabel?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowControls } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowControlsProps>(), {
  as: 'div',
  position: 'bottom-left',
  ariaLabel: 'Flow controls',
});

defineSlots<{
  'zoom-in'?: () => unknown;
  'zoom-out'?: () => unknown;
  'fit-view'?: () => unknown;
  default?: (props: { props: PartBindings }) => unknown;
}>();

const api = useFlowControls({
  position: () => props.position,
  ariaLabel: () => props.ariaLabel,
});

defineExpose({ element: api.element });
const { parts: { root, zoomInButton, zoomOutButton, fitViewButton } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <button v-bind="zoomInButton">
      <slot name="zoom-in">+</slot>
    </button>
    <button v-bind="zoomOutButton">
      <slot name="zoom-out">−</slot>
    </button>
    <button v-bind="fitViewButton">
      <slot name="fit-view">⊡</slot>
    </button>
    <slot :props="root" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <button v-bind="zoomInButton">
      <slot name="zoom-in">+</slot>
    </button>
    <button v-bind="zoomOutButton">
      <slot name="zoom-out">−</slot>
    </button>
    <button v-bind="fitViewButton">
      <slot name="fit-view">⊡</slot>
    </button>
    <slot :props="root" />
  </component>
</template>

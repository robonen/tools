<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { FlowPanelPosition } from '../composables/types';

export type { FlowPanelPosition };

/**
 * An absolutely-positioned overlay anchored to a corner/edge of the pane, for
 * chrome like controls, legends, or toolbars. Stops pointer/wheel events from
 * reaching the pane (`z-index: 2`).
 */
export interface FlowPanelProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Anchor position within the pane. @default 'top-left' */
  position?: FlowPanelPosition;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowPanel } from '../composables/useFlowParts';

const props = withDefaults(defineProps<FlowPanelProps>(), {
  as: 'div',
  position: 'top-left',
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();

const api = useFlowPanel({
  position: () => props.position,
});

defineExpose({ element: api.element });
const { parts: { panel } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="panel">
    <slot :props="panel" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="panel" :ref="panel.ref">
    <slot :props="panel" />
  </div>
  <component :is="as" v-else v-bind="panel" :ref="panel.ref">
    <slot :props="panel" />
  </component>
</template>

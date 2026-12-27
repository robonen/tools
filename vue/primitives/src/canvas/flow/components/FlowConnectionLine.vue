<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { XYPosition } from '../composables/types';

/**
 * Live preview path drawn while a connection is being dragged from a handle to
 * the pointer. Renders nothing when no connection is in progress unless
 * `forceMount` is true.
 */
export interface FlowConnectionLineProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Render the wrapper group even when idle. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowConnectionLine } from '../composables/useFlowParts';

withDefaults(defineProps<FlowConnectionLineProps>(), {
  as: 'g',
  forceMount: false,
});

defineSlots<{
  default?: (props: {
    props: PartBindings;
    from: XYPosition | null;
    to: XYPosition | null;
    valid: boolean | null;
    path: string | null;
  }) => unknown;
}>();

const api = useFlowConnectionLine();
defineExpose({ element: api.element });
const { connection, path: linePath, parts: { group, path: pathPart } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template' && (forceMount || linePath !== null)" :part="group">
    <slot
      :props="group"
      :from="connection.fromPosition"
      :to="connection.toPosition"
      :valid="connection.isValid"
      :path="linePath"
    />
  </TemplateMerge>
  <g v-else-if="as === 'g' && (forceMount || linePath !== null)" v-bind="group" :ref="group.ref">
    <slot
      :props="group"
      :from="connection.fromPosition"
      :to="connection.toPosition"
      :valid="connection.isValid"
      :path="linePath"
    >
      <path v-if="linePath !== null" v-bind="pathPart" />
    </slot>
  </g>
  <component :is="as" v-else-if="as !== 'g' && as !== 'template' && (forceMount || linePath !== null)" v-bind="group" :ref="group.ref">
    <slot
      :props="group"
      :from="connection.fromPosition"
      :to="connection.toPosition"
      :valid="connection.isValid"
      :path="linePath"
    />
  </component>
</template>

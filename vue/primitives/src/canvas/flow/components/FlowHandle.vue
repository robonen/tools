<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAs, PrimitiveAttributes } from '../../../core/primitive';
import type { HandleType, IsValidConnection, Position } from '../composables/types';

/**
 * A connection anchor placed inside a custom node. Registers itself with the
 * node sub-context (triggering a re-measure of handle geometry), positions
 * itself on the given side by default, and starts a connection on pointerdown.
 */
export interface FlowHandleProps extends /* @vue-ignore */ Omit<PrimitiveAttributes, 'id'> {
  as?: PrimitiveAs;
  /** Whether this handle starts (`source`) or ends (`target`) connections. */
  type: HandleType;
  /** Side of the node the handle sits on. */
  position: Position;
  /** Handle id; required when a node has multiple handles of one type. */
  id?: string | null;
  /** Per-handle connect enable (defaults to the node's `connectable`). */
  isConnectable?: boolean;
  /** Per-handle connection validator. */
  isValidConnection?: IsValidConnection;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useFlowHandle } from '../composables/useFlowParts';

// `isConnectable` MUST default to `undefined` so `?? nodeCtx.connectable` works.
const props = withDefaults(defineProps<FlowHandleProps>(), {
  as: 'div',
  id: null,
  isConnectable: undefined,
  isValidConnection: undefined,
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();

const api = useFlowHandle({
  type: () => props.type,
  position: () => props.position,
  id: () => props.id,
  isConnectable: () => props.isConnectable,
});

defineExpose({ element: api.element });
const { parts: { handle } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </div>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </component>
</template>

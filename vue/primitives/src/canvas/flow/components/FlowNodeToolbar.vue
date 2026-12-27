<script lang="ts">
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Position } from '../composables/types';

/**
 * A contextual toolbar anchored to its node, teleported out of the transformed
 * layer so it renders at a constant 1:1 scale regardless of zoom. Visible while
 * the node is selected by default; override with `isVisible`.
 */
export interface FlowNodeToolbarProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Force visibility; defaults to "visible while the node is selected". */
  isVisible?: boolean;
  /** Side of the node to anchor to. @default 'top' */
  position?: Position;
  /** Gap from the node edge in px. @default 8 */
  offset?: number;
  /** Teleport target. @default 'body' */
  to?: string;
  /** Disable teleporting and render in place. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useFlowNodeToolbar } from '../composables/useFlowParts';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<FlowNodeToolbarProps>(), {
  as: 'div',
  isVisible: undefined,
  position: 'top',
  offset: 8,
  to: 'body',
  disabled: false,
});

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();

const attrs = useAttrs();

const api = useFlowNodeToolbar({
  isVisible: () => props.isVisible,
  position: () => props.position,
  offset: () => props.offset,
  to: () => props.to,
});

defineExpose({ element: api.element });
const { visible, to: targetTo, parts: { toolbar } } = api;
</script>

<template>
  <Teleport v-if="visible" :to="targetTo" :disabled="disabled">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, toolbar)">
      <slot :props="mergeProps(attrs, toolbar)" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, toolbar)" :ref="toolbar.ref">
      <slot :props="mergeProps(attrs, toolbar)" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, toolbar)" :ref="toolbar.ref">
      <slot :props="mergeProps(attrs, toolbar)" />
    </component>
  </Teleport>
</template>

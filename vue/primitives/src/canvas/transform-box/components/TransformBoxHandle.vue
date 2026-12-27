<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TransformBoxHandlePosition } from '../composables/utils';

/**
 * One of the eight focusable scale handles on a `TransformBoxRoot`.
 */
export interface TransformBoxHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which edge or corner this handle controls. */
  position: TransformBoxHandlePosition;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectTransformBoxContext } from '../composables/context';
import { useTransformBoxHandle } from '../composables/useTransformBox';

const props = withDefaults(defineProps<TransformBoxHandleProps>(), {
  as: 'button',
});

const attrs = useAttrs();
const box = injectTransformBoxContext();
const api = useTransformBoxHandle({
  box,
  position: () => props.position,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  button: () => props.as === 'button',
});

defineExpose({ element: api.element, position: api.position });

const { parts: { handle } } = api;

defineSlots<{
  default?: (props: { props: typeof handle.value; position: TransformBoxHandlePosition }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" :position="position" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :position="position" />
  </button>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :position="position" />
  </component>
</template>

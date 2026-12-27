<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Focusable rotate handle button of a `TransformBoxRoot`.
 */
export interface TransformBoxRotateHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectTransformBoxContext } from '../composables/context';
import { useTransformBoxRotateHandle } from '../composables/useTransformBox';

const props = withDefaults(defineProps<TransformBoxRotateHandleProps>(), {
  as: 'button',
});

const attrs = useAttrs();
const box = injectTransformBoxContext();
const api = useTransformBoxRotateHandle({
  box,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  button: () => props.as === 'button',
});

defineExpose({ element: api.element });

const { rotation, parts: { rotateHandle } } = api;

defineSlots<{
  default?: (props: { props: typeof rotateHandle.value; rotation: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="rotateHandle">
    <slot :props="rotateHandle" :rotation="rotation" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="rotateHandle" :ref="rotateHandle.ref">
    <slot :props="rotateHandle" :rotation="rotation" />
  </button>
  <component :is="as" v-else v-bind="rotateHandle" :ref="rotateHandle.ref">
    <slot :props="rotateHandle" :rotation="rotation" />
  </component>
</template>

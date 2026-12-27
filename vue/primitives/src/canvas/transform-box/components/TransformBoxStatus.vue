<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TransformBoxValue } from '../composables/utils';

/**
 * Visually-hidden `role="status"` / `aria-live="polite"` announcer for settled `TransformBoxRoot` geometry.
 */
export interface TransformBoxStatusProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Custom summary formatter. */
  format?: (value: TransformBoxValue) => string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTransformBoxContext } from '../composables/context';
import { useTransformBoxStatus } from '../composables/useTransformBox';

const props = withDefaults(defineProps<TransformBoxStatusProps>(), {
  as: 'span',
  format: undefined,
});

const box = injectTransformBoxContext();
const api = useTransformBoxStatus({
  box,
  format: () => props.format,
});

defineExpose({ element: api.element });

const { message, parts: { status } } = api;

defineSlots<{
  default?: (props: { props: typeof status.value; message: string }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="status">
    <slot :props="status" :message="message" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="status" :ref="status.ref">
    <slot :props="status" :message="message">{{ message }}</slot>
  </span>
  <component :is="as" v-else v-bind="status" :ref="status.ref">
    <slot :props="status" :message="message">{{ message }}</slot>
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Accessible title heading/label for a `ToastRoot` (`aria-labelledby`). */
export interface ToastTitleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToastContext } from '../composables/context';
import { useToastTitle } from '../composables/useToastParts';

withDefaults(defineProps<ToastTitleProps>(), {
  as: 'div',
});

const toast = injectToastContext(null);
const api = useToastTitle({ toast });

defineExpose({ $el: api.element, element: api.element });

const { parts: { title } } = api;

defineSlots<{
  default?: (props: { props: typeof title.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="title">
    <slot :props="title" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="title" :ref="title.ref">
    <slot :props="title" />
  </div>
  <component :is="as" v-else v-bind="title" :ref="title.ref">
    <slot :props="title" />
  </component>
</template>

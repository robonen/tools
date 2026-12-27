<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/** Body text describing a `ToastRoot` (`aria-describedby`). */
export interface ToastDescriptionProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToastContext } from '../composables/context';
import { useToastDescription } from '../composables/useToastParts';

withDefaults(defineProps<ToastDescriptionProps>(), {
  as: 'div',
});

const toast = injectToastContext(null);
const api = useToastDescription({ toast });

defineExpose({ $el: api.element, element: api.element });

const { parts: { description } } = api;

defineSlots<{
  default?: (props: { props: typeof description.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="description">
    <slot :props="description" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </div>
  <component :is="as" v-else v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </component>
</template>

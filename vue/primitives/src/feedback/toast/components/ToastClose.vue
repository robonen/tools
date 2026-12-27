<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Dismiss button inside a toast. Sets `type="button"` when rendered as a
 * `<button>`, excludes its visible content from the screen-reader announcement,
 * and closes the parent `ToastRoot` on click.
 */
export interface ToastCloseProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToastContext } from '../composables/context';
import { useToastClose } from '../composables/useToastParts';

const props = withDefaults(defineProps<ToastCloseProps>(), {
  as: 'button',
});

const toast = injectToastContext();
const api = useToastClose({
  toast,
  nativeButton: () => props.as === 'button',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { close } } = api;

defineSlots<{
  default?: (props: { props: typeof close.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="close">
    <slot :props="close" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </button>
  <component :is="as" v-else v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </component>
</template>

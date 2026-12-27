<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Actionable button inside a toast (e.g. `"Undo"`). Requires `altText` so
 * screen readers announce a complete description in place of the terse visible
 * button text, and dismisses the toast on click unless prevented.
 */
export interface ToastActionProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Required accessible description announced by screen readers. */
  altText: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToastContext } from '../composables/context';
import { useToastAction } from '../composables/useToastParts';

const props = withDefaults(defineProps<ToastActionProps>(), {
  as: 'button',
});

const toast = injectToastContext(null);
const api = useToastAction({
  toast,
  altText: () => props.altText,
  nativeButton: () => props.as === 'button',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { action } } = api;

defineSlots<{
  default?: (props: { props: typeof action.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="action">
    <slot :props="action" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="action" :ref="action.ref">
    <slot :props="action" />
  </button>
  <component :is="as" v-else v-bind="action" :ref="action.ref">
    <slot :props="action" />
  </component>
</template>

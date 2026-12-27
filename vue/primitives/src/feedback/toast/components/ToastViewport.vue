<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Landmark region (`role="region"`, default `<div>`) hosting active toasts.
 * Registers as a dismissable-layer branch, pauses auto-dismiss timers on
 * hover/focus/window-blur, focuses via `hotkey`, and reverses `Tab` order
 * newest-to-oldest.
 */
export interface ToastViewportProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Accessible label overriding `ToastProvider.label`. Replaces `{hotkey}` with
   * the formatted shortcut, or accepts `(hotkey) => string`.
   */
  label?: string | ((hotkey: string) => string);
  /** Keyboard shortcut focusing the viewport (`[]` disables). @default ['F8'] */
  hotkey?: string[];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToastProviderContext } from '../composables/context';
import { useToastViewport } from '../composables/useToastViewport';

const props = withDefaults(defineProps<ToastViewportProps>(), {
  as: 'div',
  label: undefined,
  hotkey: undefined,
});

const provider = injectToastProviderContext();
const api = useToastViewport({
  provider,
  label: () => props.label,
  hotkey: () => props.hotkey,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { viewport } } = api;

defineSlots<{
  default?: (props: { props: typeof viewport.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </div>
  <component :is="as" v-else v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </component>
</template>

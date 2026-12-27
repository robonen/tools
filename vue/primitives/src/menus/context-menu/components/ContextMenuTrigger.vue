<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The region that captures secondary clicks (`contextmenu`) and touch/pen
 * long-presses, preventing the native context menu and opening
 * `ContextMenuContent` at the pointer coordinates.
 */
export interface ContextMenuTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'span'
   */
  as?: string | Component;
  /** Disables opening the context menu on this region. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectContextMenuContext } from '../composables/context';
import { useContextMenuTrigger } from '../composables/useContextMenuTrigger';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ContextMenuTriggerProps>(), {
  as: 'span',
  disabled: undefined,
});
const attrs: Record<string, unknown> = useAttrs();

const api = useContextMenuTrigger({
  menu: injectContextMenuContext(),
  disabled: () => props.disabled,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { trigger } } = api;

defineSlots<{
  default?: (props: { props: typeof trigger.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, trigger)">
    <slot :props="mergeProps(attrs, trigger)" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="mergeProps(attrs, trigger)" :ref="trigger.ref">
    <slot :props="mergeProps(attrs, trigger)" />
  </span>
  <component :is="as" v-else v-bind="mergeProps(attrs, trigger)" :ref="trigger.ref">
    <slot :props="mergeProps(attrs, trigger)" />
  </component>
</template>

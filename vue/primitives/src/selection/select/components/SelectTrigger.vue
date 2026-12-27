<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Combobox trigger (`role="combobox"`) that opens and anchors `SelectContent`,
 * handles mouse/touch pointer interactions, and supports type-to-select while closed.
 */
export interface SelectTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Disable this trigger independently of the root select. */
  disabled?: boolean;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSelectContext } from '../composables/context';
import { useSelectTrigger } from '../composables/useSelectTrigger';

const props = withDefaults(defineProps<SelectTriggerProps>(), {
  disabled: undefined,
  as: 'button',
});

const api = useSelectTrigger({
  select: injectSelectContext(),
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button',
});

defineExpose({ element: api.element });
const { parts: { trigger } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Empty-state fallback rendered when no items match the current search query
 * (or whenever the list is empty when `always` is set).
 */
export interface CommandEmptyProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Render even while `searchTerm` is empty and zero items are registered. */
  always?: boolean;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCommandContext } from '../composables/context';
import { useCommandEmpty } from '../composables/useCommandStates';

const props = withDefaults(defineProps<CommandEmptyProps>(), {
  always: undefined,
  as: 'div',
});

const { rendered, parts: { empty } } = useCommandEmpty({
  command: injectCommandContext(),
  always: () => props.always,
});
</script>

<template>
  <TemplateMerge v-if="rendered && as === 'template'" :part="empty">
    <slot :props="empty" />
  </TemplateMerge>
  <div v-else-if="rendered && as === 'div'" v-bind="empty">
    <slot :props="empty" />
  </div>
  <component :is="as" v-else-if="rendered" v-bind="empty">
    <slot :props="empty" />
  </component>
</template>

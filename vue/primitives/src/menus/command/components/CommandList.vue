<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Scrollable option container (`role="listbox"`) for a command palette:
 * tracks its content height in `--primitives-command-list-height`.
 */
export interface CommandListProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { useCommandList } from '../composables/useCommandList';

const { as = 'div' } = defineProps<CommandListProps>();

const api = useCommandList({ command: injectCommandContext() });
defineExpose({ element: api.element });
const { parts: { list } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="list">
    <slot :props="list" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </div>
  <component :is="as" v-else v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </component>
</template>

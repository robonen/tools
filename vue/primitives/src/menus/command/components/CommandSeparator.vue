<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Decorative divider (`aria-hidden="true"`) between groups or items, hidden
 * automatically while a search query is active unless `alwaysRender` is set.
 */
export interface CommandSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep the separator rendered even while `searchTerm` is non-empty. */
  alwaysRender?: boolean;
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
import { useCommandSeparator } from '../composables/useCommandStates';

const props = withDefaults(defineProps<CommandSeparatorProps>(), {
  alwaysRender: undefined,
  as: 'div',
});

const { rendered, parts: { separator } } = useCommandSeparator({
  command: injectCommandContext(),
  alwaysRender: () => props.alwaysRender,
});
</script>

<template>
  <TemplateMerge v-if="rendered && as === 'template'" :part="separator">
    <slot :props="separator" />
  </TemplateMerge>
  <div v-else-if="rendered && as === 'div'" v-bind="separator">
    <slot :props="separator" />
  </div>
  <component :is="as" v-else-if="rendered" v-bind="separator">
    <slot :props="separator" />
  </component>
</template>

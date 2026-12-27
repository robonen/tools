<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Dedicated heading element for a `CommandGroup`: automatically wires its `id`
 * into the enclosing group's `aria-labelledby`.
 */
export interface CommandGroupLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectCommandGroupContext } from '../composables/context';
import { useCommandGroupLabel } from '../composables/useCommandGroup';

const { as = 'div' } = defineProps<CommandGroupLabelProps>();

const group = injectCommandGroupContext(null);
if (!group)
  throw new Error('CommandGroupLabel must be used within CommandGroup.');

const { parts: { label } } = useCommandGroupLabel({ group });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="label">
    <slot :props="label" />
  </div>
  <component :is="as" v-else v-bind="label">
    <slot :props="label" />
  </component>
</template>

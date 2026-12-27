<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A horizontal divider (`role="separator"`) between sections of a menu, skipped
 * by keyboard focus and typeahead.
 */
export interface MenuSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useMenuSeparator } from '../composables/useMenuSeparator';

withDefaults(defineProps<MenuSeparatorProps>(), { as: 'div' });

const { parts: { separator } } = useMenuSeparator();

defineSlots<{
  default?: (props: { props: typeof separator.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="separator">
    <slot :props="separator" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="separator">
    <slot :props="separator" />
  </div>
  <component :is="as" v-else v-bind="separator">
    <slot :props="separator" />
  </component>
</template>

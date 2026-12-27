<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A non-interactive heading for a section of the menu, skipped by keyboard
 * navigation and typeahead. Inside a `MenuGroup` or `MenuRadioGroup`, its `id`
 * names the group via `aria-labelledby`.
 */
export interface MenuLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge, definePart } from '../../../core/parts';
import { injectMenuGroupContext } from '../composables/context';

withDefaults(defineProps<MenuLabelProps>(), { as: 'div' });

const group = injectMenuGroupContext(null);
const label = group ? group.parts.label : definePart(() => ({}));

defineSlots<{
  default?: (props: { props: typeof label.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </div>
  <component :is="as" v-else v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </component>
</template>

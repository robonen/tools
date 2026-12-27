<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Rendered inside a `MenuCheckboxItem` or `MenuRadioItem` while it is checked
 * (or indeterminate) and during its CSS exit animation. `forceMount` keeps it
 * rendered while unchecked too.
 */
export interface MenuItemIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while unchecked too (for your own animations). */
  forceMount?: boolean;
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMenuItemIndicatorContext } from '../composables/context';
import { useMenuItemIndicator } from '../composables/useMenuItemIndicator';

const props = withDefaults(defineProps<MenuItemIndicatorProps>(), {
  as: 'span',
  forceMount: undefined,
});

const { checked } = injectMenuItemIndicatorContext();
const { rendered, parts: { indicator } } = useMenuItemIndicator({
  checked,
  forceMount: () => props.forceMount,
});

defineSlots<{
  default?: (props: { props: typeof indicator.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template' && rendered" :part="indicator">
    <slot :props="indicator" />
  </TemplateMerge>
  <span v-else-if="as === 'span' && rendered" v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" />
  </span>
  <component :is="as" v-else-if="rendered" v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" />
  </component>
</template>

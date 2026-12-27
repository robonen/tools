<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Decorative selection indicator (`aria-hidden="true"`) inside `ComboboxItem`,
 * rendered only while the enclosing option is selected (unless `forceMount` is true).
 */
export interface ComboboxItemIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep mounted while unselected. @default false */
  forceMount?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxItemContext } from '../composables/context';
import { useComboboxItemIndicator } from '../composables/useComboboxItem';

const props = withDefaults(defineProps<ComboboxItemIndicatorProps>(), {
  forceMount: false,
});

const item = injectComboboxItemContext();
const api = useComboboxItemIndicator({
  item,
  forceMount: () => props.forceMount,
});

defineExpose({ element: api.element });

const { rendered: isRendered } = api;
const { indicator } = api.parts;
</script>

<template>
  <TemplateMerge v-if="isRendered && as === 'template'" :part="indicator">
    <slot :props="indicator" />
  </TemplateMerge>
  <span v-else-if="isRendered && (!as || as === 'span')" v-bind="indicator" :ref="indicator.ref">
    <slot />
  </span>
  <Primitive v-else-if="isRendered" :as="as" v-bind="indicator" :ref="indicator.ref">
    <slot />
  </Primitive>
</template>

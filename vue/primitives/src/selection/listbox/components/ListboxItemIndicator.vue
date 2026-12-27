<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** Rendered while its option is selected, like a check mark. Hidden from assistive technology (the option says it is selected). */
export interface ListboxItemIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectListboxOptionContext } from '../composables/context';

const { as = 'span' } = defineProps<ListboxItemIndicatorProps>();

const { selected } = injectListboxOptionContext();
</script>

<template>
  <span v-if="as === 'span' && selected" aria-hidden="true">
    <slot />
  </span>
  <component :is="as" v-else-if="as !== 'span' && selected" aria-hidden="true">
    <slot />
  </component>
</template>

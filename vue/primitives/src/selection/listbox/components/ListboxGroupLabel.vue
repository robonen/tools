<script lang="ts">
import type { Component } from 'vue';

/** The heading of a group of options. */
export interface ListboxGroupLabelProps {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectListboxGroupContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'div' } = defineProps<ListboxGroupLabelProps>();

const { label } = injectListboxGroupContext().parts;
</script>

<template>
  <div v-if="as === 'div'" v-bind="mergeProps(label, $attrs)">
    <slot />
  </div>
  <component :is="as" v-else v-bind="mergeProps(label, $attrs)">
    <slot />
  </component>
</template>

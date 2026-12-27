<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** The heading of a group of options. */
export interface ListboxGroupLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectListboxGroupContext } from '../composables/context';


const { as = 'div' } = defineProps<ListboxGroupLabelProps>();

const { label } = injectListboxGroupContext().parts;
</script>

<template>
  <div v-if="as === 'div'" v-bind="label">
    <slot />
  </div>
  <component :is="as" v-else v-bind="label">
    <slot />
  </component>
</template>

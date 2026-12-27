<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** A labelled group of options (`role="group"`), named by its `ListboxGroupLabel`. */
export interface ListboxGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { provideListboxGroupContext } from '../composables/context';
import { useListboxGroup } from '../composables/useListboxGroup';


const { as = 'div' } = defineProps<ListboxGroupProps>();

const api = useListboxGroup();
provideListboxGroupContext(api);
const { group } = api.parts;
</script>

<template>
  <div v-if="as === 'div'" v-bind="group">
    <slot />
  </div>
  <component :is="as" v-else v-bind="group">
    <slot />
  </component>
</template>

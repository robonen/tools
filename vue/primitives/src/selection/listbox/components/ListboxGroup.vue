<script lang="ts">
import type { Component } from 'vue';

/** A labelled group of options (`role="group"`), named by its `ListboxGroupLabel`. */
export interface ListboxGroupProps {
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { provideListboxGroupContext } from '../composables/context';
import { useListboxGroup } from '../composables/useListboxGroup';

defineOptions({ inheritAttrs: false });

const { as = 'div' } = defineProps<ListboxGroupProps>();

const api = useListboxGroup();
provideListboxGroupContext(api);
const { group } = api.parts;
</script>

<template>
  <div v-if="as === 'div'" v-bind="mergeProps(group, $attrs)">
    <slot />
  </div>
  <component :is="as" v-else v-bind="mergeProps(group, $attrs)">
    <slot />
  </component>
</template>

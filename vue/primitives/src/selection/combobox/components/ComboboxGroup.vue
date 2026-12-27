<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Option group (`role="group"`) inside `ComboboxViewport` that hides itself
 * automatically when none of its options match the current search query.
 */
export interface ComboboxGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Explicit element id. */
  id?: string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext, provideComboboxGroupContext } from '../composables/context';
import { useComboboxGroup } from '../composables/useComboboxItem';

const props = defineProps<ComboboxGroupProps>();

const combobox = injectComboboxContext();
const api = useComboboxGroup({
  combobox,
  id: () => props.id,
});

provideComboboxGroupContext(api);

defineExpose({ element: api.element });

const { group } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="group" :ref="group.ref">
    <slot />
  </div>
  <Primitive v-else :as="as" v-bind="group" :ref="group.ref">
    <slot />
  </Primitive>
</template>

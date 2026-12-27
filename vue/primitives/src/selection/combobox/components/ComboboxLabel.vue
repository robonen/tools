<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Accessible heading label for a `ComboboxGroup`, automatically wired to the
 * group's `aria-labelledby`.
 */
export interface ComboboxLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Explicit element id. */
  id?: string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxGroupContext } from '../composables/context';
import { useComboboxLabel } from '../composables/useComboboxItem';

const props = defineProps<ComboboxLabelProps>();

const group = injectComboboxGroupContext(null);

const api = useComboboxLabel({
  group,
  id: () => props.id,
});

defineExpose({ element: api.element });

const { label } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="label" :ref="label.ref">
    <slot />
  </div>
  <Primitive v-else :as="as" v-bind="label" :ref="label.ref">
    <slot />
  </Primitive>
</template>

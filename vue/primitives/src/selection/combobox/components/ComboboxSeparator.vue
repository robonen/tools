<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Decorative visual divider (`role="separator" aria-hidden="true"`) between
 * options or groups inside `ComboboxViewport`.
 */
export interface ComboboxSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { useComboboxSeparator } from '../composables/useComboboxItem';

defineProps<ComboboxSeparatorProps>();

const api = useComboboxSeparator();

defineExpose({ element: api.element });

const { separator } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="separator">
    <slot :props="separator" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="separator" :ref="separator.ref">
    <slot />
  </div>
  <Primitive v-else :as="as" v-bind="separator" :ref="separator.ref">
    <slot />
  </Primitive>
</template>

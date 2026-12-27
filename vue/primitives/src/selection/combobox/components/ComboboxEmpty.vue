<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Empty-state fallback (`role="presentation"`) rendered when zero options match
 * the search query (or unconditionally when `always` is true).
 */
export interface ComboboxEmptyProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Render even when matching options exist. @default false */
  always?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContext } from '../composables/context';
import { useComboboxEmpty } from '../composables/useComboboxItem';

const props = withDefaults(defineProps<ComboboxEmptyProps>(), {
  always: false,
});

const combobox = injectComboboxContext();
const api = useComboboxEmpty({
  combobox,
  always: () => props.always,
});

defineExpose({ element: api.element });

const { rendered: isRendered } = api;
const { empty } = api.parts;
</script>

<template>
  <TemplateMerge v-if="isRendered && as === 'template'" :part="empty">
    <slot :props="empty" />
  </TemplateMerge>
  <div v-else-if="isRendered && (!as || as === 'div')" v-bind="empty" :ref="empty.ref">
    <slot />
  </div>
  <Primitive v-else-if="isRendered" :as="as" v-bind="empty" :ref="empty.ref">
    <slot />
  </Primitive>
</template>

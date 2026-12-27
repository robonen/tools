<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * Shows that its checkbox is checked or indeterminate: it is rendered only in
 * those states (after any CSS exit animation ends) and mirrors the root's
 * `data-state` and `data-disabled`. Put the check and dash icons inside; the
 * slot's `state` tells which one to show. `forceMount` keeps it rendered in
 * every state.
 */
export interface CheckboxIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while unchecked too (for your own animations). */
  forceMount?: boolean;
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { usePresence } from '../../../core/behaviors/usePresence';
import { injectCheckboxContext } from '../composables/context';


const { as = 'span', forceMount = false } = defineProps<CheckboxIndicatorProps>();

const { parts: { indicator }, state } = injectCheckboxContext();
const { isPresent, setRef } = usePresence(() => state.value !== false);

// A single root element (no wrapping <template>), so a parent's scoped styles reach it.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <span v-if="as === 'span' && (forceMount || isPresent)" v-bind="indicator" :ref="setRef">
    <slot :state="state" />
  </span>
  <component :is="as" v-else-if="as !== 'span' && (forceMount || isPresent)" v-bind="indicator" :ref="setRef">
    <slot :state="state" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';

/**
 * Shows that its checkbox is checked or indeterminate: it is rendered only in
 * those states (after any CSS exit animation ends) and mirrors the root's
 * `data-state` and `data-disabled`. Put the check and dash icons inside; the
 * slot's `state` tells which one to show. `forceMount` keeps it rendered in
 * every state.
 */
export interface CheckboxIndicatorProps {
  /** Keep it rendered while unchecked too (for your own animations). */
  forceMount?: boolean;
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { usePresence } from '../../../core/behaviors/usePresence';
import { injectCheckboxContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'span', forceMount = false } = defineProps<CheckboxIndicatorProps>();

const { parts: { indicator }, state } = injectCheckboxContext();
const { isPresent, setRef } = usePresence(() => state.value !== false);
</script>

<template>
  <!-- A single root element (no wrapping <template>), so a parent's scoped styles reach it. -->
  <span v-if="as === 'span' && (forceMount || isPresent)" v-bind="mergeProps(indicator, $attrs)" :ref="setRef">
    <slot :state="state" />
  </span>
  <component :is="as" v-else-if="as !== 'span' && (forceMount || isPresent)" v-bind="mergeProps(indicator, $attrs)" :ref="setRef">
    <slot :state="state" />
  </component>
</template>

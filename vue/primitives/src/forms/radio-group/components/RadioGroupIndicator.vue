<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * Shows that its radio (`RadioGroupItem` or `Radio`) is checked: it is
 * rendered only then (after any CSS exit animation ends) and mirrors the
 * radio's `data-state` and `data-disabled`. Style it as the dot. `forceMount`
 * keeps it rendered while unchecked too.
 */
export interface RadioGroupIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while unchecked too (for your own animations). */
  forceMount?: boolean;
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { usePresence } from '../../../core/behaviors/usePresence';
import { injectRadioContext } from '../composables/context';

const { as = 'span', forceMount = false } = defineProps<RadioGroupIndicatorProps>();

const { parts: { indicator }, checked } = injectRadioContext();
const { isPresent, setRef } = usePresence(() => checked.value);

// A single root element (no wrapping <template>), so a parent's scoped styles reach it.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <span v-if="as === 'span' && (forceMount || isPresent)" v-bind="indicator" :ref="setRef">
    <slot :checked="checked" />
  </span>
  <component :is="as" v-else-if="as !== 'span' && (forceMount || isPresent)" v-bind="indicator" :ref="setRef">
    <slot :checked="checked" />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The moving part of a switch. Mirrors the root's `data-state`
 * (`checked`/`unchecked`) and `data-disabled`, so it can be animated with
 * `data-[state=checked]` selectors. It has no state of its own.
 */
export interface SwitchThumbProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectSwitchContext } from '../composables/context';


const { as = 'span' } = defineProps<SwitchThumbProps>();

const { parts: { thumb }, checked } = injectSwitchContext();
</script>

<template>
  <span v-if="as === 'span'" v-bind="thumb">
    <slot :checked="checked" />
  </span>
  <component :is="as" v-else v-bind="thumb">
    <slot :checked="checked" />
  </component>
</template>

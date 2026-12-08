<script lang="ts">
import type { Component } from 'vue';

/**
 * The moving part of a switch. Mirrors the root's `data-state`
 * (`checked`/`unchecked`) and `data-disabled`, so it can be animated with
 * `data-[state=checked]` selectors. It has no state of its own.
 */
export interface SwitchThumbProps {
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectSwitchContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'span' } = defineProps<SwitchThumbProps>();

const { parts: { thumb }, checked } = injectSwitchContext();
</script>

<template>
  <span v-if="as === 'span'" v-bind="mergeProps(thumb, $attrs)">
    <slot :checked="checked" />
  </span>
  <component :is="as" v-else v-bind="mergeProps(thumb, $attrs)">
    <slot :checked="checked" />
  </component>
</template>

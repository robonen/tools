<script lang="ts">
import type { Component } from 'vue';

/**
 * The panel the trigger shows and hides. It is in the page while open and
 * during its exit animation or transition (always, with the root's
 * `unmountOnHide: false`), and `hidden` otherwise. While it shows, it carries
 * its natural size as `--collapsible-content-height` and
 * `--collapsible-content-width`, for CSS animations like
 * `@keyframes open { from { height: 0 } to { height: var(--collapsible-content-height) } }`.
 * A collapsible open from the start does not animate in.
 */
export interface CollapsibleContentProps {
  /** Keep it rendered while closed too (for your own animations). It is still `hidden`. */
  forceMount?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectCollapsibleContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'div', forceMount = false } = defineProps<CollapsibleContentProps>();

const emit = defineEmits<{
  /** Find-in-page revealed text in the closed content, and the collapsible opened. */
  contentFound: [];
}>();

const { parts: { content }, open, rendered } = injectCollapsibleContext();
</script>

<template>
  <!-- A single root element (no wrapping <template>), so a parent's scoped styles reach it. -->
  <div v-if="as === 'div' && (forceMount || rendered)" v-bind="mergeProps(content, $attrs)" :ref="content.ref" @beforematch="emit('contentFound')">
    <slot :open="open" />
  </div>
  <component :is="as" v-else-if="as !== 'div' && (forceMount || rendered)" v-bind="mergeProps(content, $attrs)" :ref="content.ref" @beforematch="emit('contentFound')">
    <slot :open="open" />
  </component>
</template>

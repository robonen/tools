<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The panel of a section: a `region` named by its trigger. It is in the page
 * while open and during its exit animation or transition (always, with
 * `unmountOnHide: false`, as `hidden="until-found"` that find-in-page opens),
 * and carries its natural size as `--accordion-content-height` and
 * `--accordion-content-width` for CSS animations. A section open from the
 * start does not animate in.
 */
export interface AccordionContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Keep it rendered while closed too (for your own animations). It is still `hidden`. */
  forceMount?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectAccordionItemContext } from '../composables/context';

const { as = 'div', forceMount = false } = defineProps<AccordionContentProps>();

const emit = defineEmits<{
  /** Find-in-page revealed text in the closed content, and the section opened. */
  contentFound: [];
}>();

const { parts: { content }, open, rendered } = injectAccordionItemContext();

// A single root element (no wrapping <template>), so a parent's scoped styles reach it.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <div v-if="as === 'div' && (forceMount || rendered)" v-bind="content" :ref="content.ref" @beforematch="emit('contentFound')">
    <slot :open="open" />
  </div>
  <component :is="as" v-else-if="as !== 'div' && (forceMount || rendered)" v-bind="content" :ref="content.ref" @beforematch="emit('contentFound')">
    <slot :open="open" />
  </component>
</template>

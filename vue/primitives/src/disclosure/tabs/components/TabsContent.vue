<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { TabsValue } from '../composables/useTabs';

/**
 * The panel of a tab (`role="tabpanel"`, labelled by its tab). In the page
 * while selected and during its exit animation or transition; inactive panels
 * stay in the page, `hidden`, with the root's `unmountOnHide: false` or with
 * `forceMount`. A panel selected from the start does not animate in.
 */
export interface TabsContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The value of its tab. */
  value: TabsValue;
  /** Keep it rendered while inactive too (still `hidden`). */
  forceMount?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { injectTabsContext } from '../composables/context';
import { useTabsContent } from '../composables/useTabsContent';


const props = withDefaults(defineProps<TabsContentProps>(), { forceMount: undefined, as: 'div' });

const { parts: { content }, rendered, selected } = useTabsContent({
  tabs: injectTabsContext(),
  value: () => props.value,
  forceMount: () => props.forceMount,
});

// A single root element (no wrapping <template>), so a parent's scoped styles reach it.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <div v-if="as === 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot :selected="selected" />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="content" :ref="content.ref">
    <slot :selected="selected" />
  </component>
</template>

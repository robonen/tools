<script lang="ts">
import type { Component } from 'vue';
import type { TabsValue } from '../composables/useTabs';

/**
 * The panel of a tab (`role="tabpanel"`, labelled by its tab). In the page
 * while selected and during its exit animation or transition; inactive panels
 * stay in the page, `hidden`, with the root's `unmountOnHide: false` or with
 * `forceMount`. A panel selected from the start does not animate in.
 */
export interface TabsContentProps {
  /** The value of its tab. */
  value: TabsValue;
  /** Keep it rendered while inactive too (still `hidden`). */
  forceMount?: boolean;
  /** The element to render. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectTabsContext } from '../composables/context';
import { useTabsContent } from '../composables/useTabsContent';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TabsContentProps>(), { forceMount: undefined, as: 'div' });

const { parts: { content }, rendered, selected } = useTabsContent({
  tabs: injectTabsContext(),
  value: () => props.value,
  forceMount: () => props.forceMount,
});
</script>

<template>
  <!-- A single root element (no wrapping <template>), so a parent's scoped styles reach it. -->
  <div v-if="as === 'div' && rendered" v-bind="mergeProps(content, $attrs)" :ref="content.ref">
    <slot :selected="selected" />
  </div>
  <component :is="as" v-else-if="as !== 'div' && rendered" v-bind="mergeProps(content, $attrs)" :ref="content.ref">
    <slot :selected="selected" />
  </component>
</template>

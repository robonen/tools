<script lang="ts">
import type { Component } from 'vue';

/**
 * A visual cue that follows the selected tab, like a sliding underline.
 * Render it inside `TabsList`; it carries the tab's size and offset as
 * `--tabs-indicator-size` and `--tabs-indicator-position` (width/left, or
 * height/top when vertical) and appears once the tab has been measured.
 */
export interface TabsIndicatorProps {
  /** The element to render. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { injectTabsContext } from '../composables/context';
import { useTabsIndicator } from '../composables/useTabsIndicator';

defineOptions({ inheritAttrs: false });

const { as = 'span' } = defineProps<TabsIndicatorProps>();

const { parts: { indicator }, measured } = useTabsIndicator({ tabs: injectTabsContext() });
</script>

<template>
  <span v-if="as === 'span' && measured" v-bind="mergeProps(indicator, $attrs)">
    <slot />
  </span>
  <component :is="as" v-else-if="as !== 'span' && measured" v-bind="mergeProps(indicator, $attrs)">
    <slot />
  </component>
</template>

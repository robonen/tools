<script lang="ts">
import type { Component } from 'vue';
import type { TabsValue } from '../composables/useTabs';

/**
 * A tab: selects its `value` on click, Enter or Space, and shows its panel.
 * Carries `aria-selected`, `aria-controls` (while the panel is in the page)
 * and `data-state` (`active`/`inactive`). Render one per panel inside
 * `TabsList`.
 */
export interface TabsTriggerProps {
  /** The value it selects; its `TabsContent` has the same one. */
  value: TabsValue;
  disabled?: boolean;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectTabsContext } from '../composables/context';
import { useTabsTrigger } from '../composables/useTabsTrigger';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<TabsTriggerProps>(), { disabled: undefined, as: 'button' });

const { parts: { trigger }, selected } = useTabsTrigger({
  tabs: injectTabsContext(),
  value: () => props.value,
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :selected="selected" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot :selected="selected" />
  </button>
  <component :is="as" v-else v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot :selected="selected" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ToolbarOrientation } from '../composables/useToolbar';

/**
 * A visual divider between groups of controls inside a `ToolbarRoot`
 * (`role="separator"`). When `orientation` is omitted it automatically takes
 * the opposite of the toolbar's orientation (a horizontal toolbar gets a
 * vertical separator). Pass `decorative` to omit it from assistive technology.
 */
export interface ToolbarSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'span'
   */
  as?: string | Component;
  /** Explicit orientation; defaults to the inverse of the toolbar's orientation. */
  orientation?: ToolbarOrientation;
  /** Hide from assistive technology (`role="none"`). @default false */
  decorative?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToolbarContext } from '../composables/context';
import { useToolbarSeparator } from '../composables/useToolbarSeparator';

const props = withDefaults(defineProps<ToolbarSeparatorProps>(), {
  as: 'span',
  decorative: undefined,
});

const api = useToolbarSeparator({
  toolbar: injectToolbarContext(),
  orientation: () => props.orientation,
  decorative: () => props.decorative,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { separator } } = api;

defineSlots<{
  default?: (props: { props: typeof separator.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="separator">
    <slot :props="separator" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="separator" :ref="separator.ref">
    <slot :props="separator" />
  </span>
  <component :is="as" v-else v-bind="separator" :ref="separator.ref">
    <slot :props="separator" />
  </component>
</template>

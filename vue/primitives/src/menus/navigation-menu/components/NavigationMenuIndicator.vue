<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Decorative highlight (`aria-hidden="true"`) that teleports into
 * `NavigationMenuList`'s positioned wrapper and tracks the active trigger via
 * `--primitives-navigation-menu-indicator-{size,position}` CSS variables.
 */
export interface NavigationMenuIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** Keep mounted regardless of visibility. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContext } from '../composables/context';
import { useNavigationMenuIndicator } from '../composables/useNavigationMenuIndicator';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NavigationMenuIndicatorProps>(), {
  as: 'div',
  forceMount: undefined,
});
const attrs: Record<string, unknown> = useAttrs();

const api = useNavigationMenuIndicator({
  menu: injectNavigationMenuContext(),
  forceMount: () => props.forceMount,
});

defineExpose({ $el: api.element, element: api.element });

const { rendered, track, parts: { indicator } } = api;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <Teleport v-if="track && rendered" :to="track">
    <TemplateMerge v-if="as === 'template'" :part="mergeProps(attrs, indicator)">
      <slot :props="mergeProps(attrs, indicator)" />
    </TemplateMerge>
    <div v-else-if="as === 'div'" v-bind="mergeProps(attrs, indicator)" :ref="indicator.ref">
      <slot :props="mergeProps(attrs, indicator)" />
    </div>
    <component :is="as" v-else v-bind="mergeProps(attrs, indicator)" :ref="indicator.ref">
      <slot :props="mergeProps(attrs, indicator)" />
    </component>
  </Teleport>
</template>

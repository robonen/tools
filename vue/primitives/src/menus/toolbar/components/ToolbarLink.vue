<script lang="ts">
import type { AnchorHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A link within a `ToolbarRoot`, rendered as an `<a>` by default. Joins the
 * toolbar's roving tab stop and triggers a click on Space so keyboard users
 * can activate it like other toolbar controls.
 */
export interface ToolbarLinkProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ AnchorHTMLAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'a'
   */
  as?: string | Component;
  /** Optional element id (also used as its `currentTabStopId` key). */
  id?: string;
  /** Disables the link and skips it during roving navigation. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToolbarContext } from '../composables/context';
import { useToolbarLink } from '../composables/useToolbarLink';

const props = withDefaults(defineProps<ToolbarLinkProps>(), {
  as: 'a',
  disabled: undefined,
});

const api = useToolbarLink({
  toolbar: injectToolbarContext(),
  id: () => props.id,
  disabled: () => props.disabled,
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { link } } = api;

defineSlots<{
  default?: (props: { props: typeof link.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="link">
    <slot :props="link" />
  </TemplateMerge>
  <a v-else-if="as === 'a'" v-bind="link" :ref="link.ref">
    <slot :props="link" />
  </a>
  <component :is="as" v-else v-bind="link" :ref="link.ref">
    <slot :props="link" />
  </component>
</template>

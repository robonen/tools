<script lang="ts">
import type { ButtonHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A focusable button control within a `ToolbarRoot`. Participates in the
 * toolbar's single roving tab stop so arrow keys move across it while skipping
 * disabled items.
 */
export interface ToolbarButtonProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'button'
   */
  as?: string | Component;
  /** Optional element id (also used as its `currentTabStopId` key). */
  id?: string;
  /** Disables the button and skips it during roving navigation. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectToolbarContext } from '../composables/context';
import { useToolbarButton } from '../composables/useToolbarButton';

const props = withDefaults(defineProps<ToolbarButtonProps>(), {
  as: 'button',
  disabled: undefined,
});

const api = useToolbarButton({
  toolbar: injectToolbarContext(),
  id: () => props.id,
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { button } } = api;

defineSlots<{
  default?: (props: { props: typeof button.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="button">
    <slot :props="button" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="button" :ref="button.ref">
    <slot :props="button" />
  </button>
  <component :is="as" v-else v-bind="button" :ref="button.ref">
    <slot :props="button" />
  </component>
</template>

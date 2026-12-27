<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A panel that its trigger shows and hides (WAI-ARIA disclosure), like a
 * "show more" section or an FAQ entry. Holds the open state, uncontrolled
 * (`defaultOpen`) or with `v-model:open`, and reflects it as `data-state`
 * (`open`/`closed`) on every part. With `unmountOnHide: false` the closed
 * content stays in the page as `hidden="until-found"`: find-in-page reaches
 * its text and opens the collapsible.
 */
export interface CollapsibleRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled open state (`v-model:open`). */
  open?: boolean;
  /** The initial open state while uncontrolled. @default false */
  defaultOpen?: boolean;
  disabled?: boolean;
  /** Unmount the content while closed. @default true */
  unmountOnHide?: boolean;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideCollapsibleContext } from '../composables/context';
import { useCollapsible } from '../composables/useCollapsible';


const props = withDefaults(defineProps<CollapsibleRootProps>(), {
  open: undefined,
  disabled: undefined,
  unmountOnHide: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:open': [open: boolean] }>();

const api = useCollapsible({
  open: () => props.open,
  defaultOpen: props.defaultOpen,
  disabled: () => props.disabled,
  unmountOnHide: () => props.unmountOnHide,
  onChange: open => emit('update:open', open),
});

provideCollapsibleContext(api);
defineExpose({ open: api.open, element: api.rootElement });

const { root } = api.parts;
// Not `open`: the prop of that name is in the template's scope.
const { open: isOpen } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :open="isOpen" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :open="isOpen" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :open="isOpen" />
  </component>
</template>

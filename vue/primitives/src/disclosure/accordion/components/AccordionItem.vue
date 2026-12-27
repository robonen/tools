<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * One section: an `AccordionHeader` with its `AccordionTrigger`, and an
 * `AccordionContent`. `data-state` is `open` or `closed`.
 */
export interface AccordionItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Its value, unique in the accordion. */
  value: string;
  disabled?: boolean;
  /** Overrides the root's `unmountOnHide` for this item. */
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
import { injectAccordionContext, provideAccordionItemContext } from '../composables/context';
import { useAccordionItem } from '../composables/useAccordionItem';

const props = withDefaults(defineProps<AccordionItemProps>(), {
  disabled: undefined,
  unmountOnHide: undefined,
  as: 'div',
});

const api = useAccordionItem({
  accordion: injectAccordionContext(),
  value: () => props.value,
  disabled: () => props.disabled,
  unmountOnHide: () => props.unmountOnHide,
});

provideAccordionItemContext(api);

const { parts: { item }, open } = api;
// Not `disabled`: the prop of that name is in the template's scope.
const { disabled: isDisabled } = api;

defineExpose({ open, disabled: isDisabled });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :open="open" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :open="open" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :open="open" />
  </component>
</template>

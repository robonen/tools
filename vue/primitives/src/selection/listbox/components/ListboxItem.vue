<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * An option (`role="option"`): a click selects it, and so do Enter and Space
 * while it is highlighted. Carries `data-state` (`checked`/`unchecked`),
 * `data-highlighted` and `data-disabled` for styling.
 */
export interface ListboxItemProps<V = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  value: V;
  disabled?: boolean;
  /** The text typeahead matches. @default its text content */
  textValue?: string;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="V = unknown">
import { TemplateMerge } from '../../../core/parts';
import { injectListboxContext, provideListboxOptionContext } from '../composables/context';
import { useListboxOption } from '../composables/useListboxOption';


const props = withDefaults(defineProps<ListboxItemProps<V>>(), { disabled: undefined, as: 'div' });

const emit = defineEmits<{
  /** Before a click or key selects it: `event.preventDefault()` cancels the selection. */
  select: [event: Event];
}>();

const { parts: { option }, selected, highlighted } = useListboxOption<V>({
  listbox: injectListboxContext() as never,
  value: () => props.value,
  disabled: () => props.disabled,
  textValue: () => props.textValue,
  onSelect: event => emit('select', event),
});

provideListboxOptionContext({ selected });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="option">
    <slot :props="option" :selected="selected" :highlighted="highlighted" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="option" :ref="option.ref">
    <slot :props="option" :selected="selected" :highlighted="highlighted" />
  </div>
  <component :is="as" v-else v-bind="option" :ref="option.ref">
    <slot :props="option" :selected="selected" :highlighted="highlighted" />
  </component>
</template>

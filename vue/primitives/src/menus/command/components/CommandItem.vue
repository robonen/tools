<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { CommandSelectDetail } from '../composables/useCommand';

/**
 * Selectable option (`role="option"`) inside a command palette: separates
 * `aria-selected` (committed selection) from `data-highlighted` (active item)
 * and emits a cancelable `select` event on click or `Enter`.
 */
export interface CommandItemProps<V = string> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Item identity value. */
  value: V;
  /** Plain-text label for filtering when `value` is an opaque key or object. */
  textValue?: string;
  /** Additional terms matched by the scoring filter. */
  keywords?: readonly string[];
  /** Disable this item. */
  disabled?: boolean;
  /** Keep visible even when filtered out by `searchTerm`. */
  forceMount?: boolean;
  /** Explicit element id. */
  id?: string;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}

export interface CommandItemEmits<V = string> {
  select: [event: CustomEvent<CommandSelectDetail<V>>];
}
</script>

<script setup lang="ts" generic="V = string">
import { TemplateMerge } from '../../../core/parts';
import { injectCommandContext, injectCommandGroupContext, provideCommandItemContext } from '../composables/context';
import { useCommandItem } from '../composables/useCommandItem';

const props = withDefaults(defineProps<CommandItemProps<V>>(), {
  disabled: undefined,
  forceMount: undefined,
  as: 'div',
});

const emit = defineEmits<CommandItemEmits<V>>();

const api = useCommandItem<V>({
  command: injectCommandContext() as never,
  group: injectCommandGroupContext(null),
  value: () => props.value,
  textValue: () => props.textValue,
  keywords: () => props.keywords,
  disabled: () => props.disabled,
  forceMount: () => props.forceMount,
  id: () => props.id,
  onSelect: event => emit('select', event),
});

provideCommandItemContext({ selected: api.selected });
defineExpose({ element: api.element, selected: api.selected, highlighted: api.highlighted, visible: api.visible });

const { parts: { item }, selected, highlighted, disabled: itemDisabled } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="selected" :highlighted="highlighted" :disabled="itemDisabled" />
  </component>
</template>

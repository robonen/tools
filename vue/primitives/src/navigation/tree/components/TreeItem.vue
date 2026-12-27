<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { FlatItem } from '../composables/flatten';
import type { TreeItemSelectEvent, TreeItemToggleEvent } from '../composables/useTreeItem';

/**
 * Single node (`role="treeitem"`) inside `TreeRoot`: participates in the
 * single-tabstop roving focus group, binds `aria-level`/`aria-setsize`/
 * `aria-posinset`/`aria-selected`/`aria-expanded`, emits cancelable `select`
 * and `toggle` events, and exposes `handleSelect` / `handleToggle` to its slot.
 */
export interface TreeItemProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Flattened node descriptor produced by `TreeRoot`'s `flatItems`. */
  item: FlatItem<T>;
  /** Disable this item independently of the root. @default false */
  disabled?: boolean;
  /** Element or component to render, or `'template'` to merge onto child. @default 'li' */
  as?: string | Component;
}

export interface TreeItemEmits<T = unknown> {
  /** Cancelable: call `event.preventDefault()` to block selection. */
  select: [event: TreeItemSelectEvent<T>];
  /** Cancelable: call `event.preventDefault()` to block expand/collapse. */
  toggle: [event: TreeItemToggleEvent<T>];
}
</script>

<script setup lang="ts" generic="T = unknown">
import type { UseTreeReturn } from '../composables/useTree';
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectTreeContext } from '../composables/context';
import { useTreeItem } from '../composables/useTreeItem';

const props = withDefaults(defineProps<TreeItemProps<T>>(), {
  disabled: undefined,
});

const emit = defineEmits<TreeItemEmits<T>>();

const tree = injectTreeContext() as unknown as UseTreeReturn<T>;
const api = useTreeItem<T>({
  tree,
  item: () => props.item,
  disabled: () => props.disabled,
  onSelect: event => emit('select', event),
  onToggle: event => emit('toggle', event),
});

defineExpose({
  element: api.element,
  isExpanded: api.isExpanded,
  isSelected: api.isSelected,
  isIndeterminate: api.isIndeterminate,
  isDisabled: api.isDisabled,
  handleSelect: api.handleSelect,
  handleToggle: api.handleToggle,
});

const {
  item: currentItem,
  isExpanded,
  isSelected,
  isIndeterminate,
  isDisabled,
  handleSelect,
  handleToggle,
} = api;
const { item: itemPart } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="itemPart">
    <slot
      :props="itemPart"
      :item="currentItem"
      :is-expanded="isExpanded"
      :is-selected="isSelected"
      :is-indeterminate="isIndeterminate"
      :is-disabled="isDisabled"
      :handle-select="handleSelect"
      :handle-toggle="handleToggle"
    />
  </TemplateMerge>
  <li v-else-if="!as || as === 'li'" v-bind="itemPart" :ref="itemPart.ref">
    <slot
      :props="itemPart"
      :item="currentItem"
      :is-expanded="isExpanded"
      :is-selected="isSelected"
      :is-indeterminate="isIndeterminate"
      :is-disabled="isDisabled"
      :handle-select="handleSelect"
      :handle-toggle="handleToggle"
    />
  </li>
  <Primitive v-else :as="as" v-bind="itemPart" :ref="itemPart.ref">
    <slot
      :props="itemPart"
      :item="currentItem"
      :is-expanded="isExpanded"
      :is-selected="isSelected"
      :is-indeterminate="isIndeterminate"
      :is-disabled="isDisabled"
      :handle-select="handleSelect"
      :handle-toggle="handleToggle"
    />
  </Primitive>
</template>

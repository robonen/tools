<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Draggable and keyboard-reorderable list item inside `SortableRoot`. */
export interface SortableItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  index: number;
  disabled?: boolean;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSortableContext } from '../composables/context';
import { useSortableItem } from '../composables/useSortable';

const props = withDefaults(defineProps<SortableItemProps>(), {
  disabled: undefined,
  as: 'div',
});

const sortable = injectSortableContext();
const api = useSortableItem({
  sortable,
  index: () => props.index,
  disabled: () => props.disabled,
});

defineExpose({ element: api.element, isGrabbed: api.isGrabbed, isDragging: api.isDragging });
const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :is-grabbed="api.isGrabbed.value" :is-dragging="api.isDragging.value" :is-over="api.isOver.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item" :ref="item.ref">
    <slot :props="item" :is-grabbed="api.isGrabbed.value" :is-dragging="api.isDragging.value" :is-over="api.isOver.value" />
  </div>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :is-grabbed="api.isGrabbed.value" :is-dragging="api.isDragging.value" :is-over="api.isOver.value" />
  </component>
</template>

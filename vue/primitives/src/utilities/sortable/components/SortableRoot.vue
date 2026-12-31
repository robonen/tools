<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../config-provider';
import type { SortableOrientation } from '../composables/useSortable';

/** Headless reorderable list supporting pointer drag-and-drop and WAI-ARIA keyboard grab/move/drop/cancel. */
export interface SortableRootProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: T[];
  defaultValue?: T[];
  orientation?: SortableOrientation;
  dir?: Direction;
  disabled?: boolean;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = unknown">
import { TemplateMerge } from '../../../core/parts';
import { provideSortableContext } from '../composables/context';
import { useSortable } from '../composables/useSortable';

const props = withDefaults(defineProps<SortableRootProps<T>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  orientation: undefined,
  dir: undefined,
  disabled: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [items: T[]] }>();

const api = useSortable<T>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  disabled: () => props.disabled,
  id: () => props.id,
  onChange: items => emit('update:modelValue', items),
});

provideSortableContext(api as never);
defineExpose({ element: api.element, items: api.items, reorder: api.reorder });
const { root, liveRegion } = api.parts;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :items="api.items.value" :active-index="api.activeIndex.value" />
    </TemplateMerge>
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :active-index="api.activeIndex.value" />
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :active-index="api.activeIndex.value" />
    <span v-bind="liveRegion">{{ api.liveMessage.value }}</span>
  </component>
</template>

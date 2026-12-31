<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Dynamic field array primitive supporting add/remove/reorder, min/max bounds, and `FormRoot` integration. */
export interface RepeaterRootProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  name?: string;
  modelValue?: T[];
  defaultValue?: T[];
  createItem?: () => T;
  min?: number;
  max?: number;
  disabled?: boolean;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = unknown">
import { TemplateMerge } from '../../../core/parts';
import { provideRepeaterContext } from '../composables/context';
import { useRepeater } from '../composables/useRepeater';

const props = withDefaults(defineProps<RepeaterRootProps<T>>(), {
  name: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  createItem: undefined,
  min: undefined,
  max: undefined,
  disabled: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [items: T[]] }>();

const api = useRepeater<T>({
  name: props.name !== undefined ? () => props.name : undefined,
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  createItem: props.createItem,
  min: () => props.min,
  max: () => props.max,
  disabled: () => props.disabled,
  id: () => props.id,
  onChange: items => emit('update:modelValue', items),
});

provideRepeaterContext(api as never);
defineExpose({
  element: api.element,
  items: api.items,
  add: api.add,
  remove: api.remove,
  move: api.move,
  update: api.update,
});
const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :items="api.items.value" :can-add="api.canAdd.value" :add="api.add" :update="api.update" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :can-add="api.canAdd.value" :add="api.add" :update="api.update" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :can-add="api.canAdd.value" :add="api.add" :update="api.update" />
  </component>
</template>

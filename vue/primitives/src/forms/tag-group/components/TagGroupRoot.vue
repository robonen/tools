<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { TagGroupSelectionMode } from '../composables/useTagGroup';

/** Roving-focus tag group supporting optional selection and keyboard/button removal. */
export interface TagGroupRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: string[];
  defaultValue?: string[];
  selectionMode?: TagGroupSelectionMode;
  orientation?: 'horizontal' | 'vertical';
  dir?: Direction;
  loop?: boolean;
  disabled?: boolean;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideTagGroupContext } from '../composables/context';
import { useTagGroup } from '../composables/useTagGroup';

const props = withDefaults(defineProps<TagGroupRootProps>(), {
  modelValue: undefined,
  selectionMode: undefined,
  orientation: undefined,
  dir: undefined,
  loop: undefined,
  disabled: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
  remove: [key: string];
}>();

const api = useTagGroup({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  selectionMode: () => props.selectionMode,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  id: () => props.id,
  onChange: value => emit('update:modelValue', value),
  onRemove: key => emit('remove', key),
});

provideTagGroupContext(api);
defineExpose({ element: api.element, selectedKeys: api.selectedKeys, removeTag: api.removeTag });
const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :selected-keys="api.selectedKeys.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :selected-keys="api.selectedKeys.value" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :selected-keys="api.selectedKeys.value" />
  </component>
</template>

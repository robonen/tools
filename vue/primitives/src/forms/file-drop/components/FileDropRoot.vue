<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { RejectedFile } from '../composables/validate';

/** Drag-and-drop and click-to-browse file picker with MIME/extension, size, and count validation. */
export interface FileDropRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: File[];
  defaultValue?: File[];
  accept?: string | readonly string[];
  multiple?: boolean;
  maxFiles?: number;
  maxSize?: number;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideFileDropContext } from '../composables/context';
import { useFileDrop } from '../composables/useFileDrop';

const props = withDefaults(defineProps<FileDropRootProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  accept: undefined,
  multiple: undefined,
  maxFiles: undefined,
  maxSize: undefined,
  disabled: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [files: File[]];
  reject: [rejected: RejectedFile[]];
}>();

const api = useFileDrop({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  accept: () => props.accept,
  multiple: () => props.multiple,
  maxFiles: () => props.maxFiles,
  maxSize: () => props.maxSize,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: files => emit('update:modelValue', files),
  onReject: rejected => emit('reject', rejected),
});

provideFileDropContext(api);
defineExpose({
  element: api.element,
  files: api.files,
  rejected: api.rejected,
  openPicker: api.openPicker,
  removeFile: api.removeFile,
  clear: api.clear,
});
const { root, input } = api.parts;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :files="api.files.value"
        :rejected="api.rejected.value"
        :is-dragging="api.isDragging.value"
        :remove-file="api.removeFile"
      />
    </TemplateMerge>
    <input v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :files="api.files.value"
      :rejected="api.rejected.value"
      :is-dragging="api.isDragging.value"
      :remove-file="api.removeFile"
    />
    <input v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :files="api.files.value"
      :rejected="api.rejected.value"
      :is-dragging="api.isDragging.value"
      :remove-file="api.removeFile"
    />
    <input v-bind="input" :ref="input.ref">
  </component>
</template>

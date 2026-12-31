<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Interactive drop target region inside `FileDropRoot`. */
export interface FileDropDropzoneProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFileDropContext } from '../composables/context';

withDefaults(defineProps<FileDropDropzoneProps>(), { as: 'div' });
const api = injectFileDropContext();
const { dropzone } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="dropzone">
    <slot :props="dropzone" :is-dragging="api.isDragging.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="dropzone" :ref="dropzone.ref">
    <slot :props="dropzone" :is-dragging="api.isDragging.value" />
  </div>
  <component :is="as" v-else v-bind="dropzone" :ref="dropzone.ref">
    <slot :props="dropzone" :is-dragging="api.isDragging.value" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button clearing all selected files inside `FileDropRoot`. */
export interface FileDropClearProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFileDropContext } from '../composables/context';

withDefaults(defineProps<FileDropClearProps>(), { as: 'button' });
const api = injectFileDropContext();
const { clear } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="clear">
    <slot :props="clear" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="clear" :ref="clear.ref">
    <slot :props="clear" />
  </button>
  <component :is="as" v-else v-bind="clear" :ref="clear.ref">
    <slot :props="clear" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Helper text linked to its `FieldRoot` control via `aria-describedby`. */
export interface FieldDescriptionProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFieldContext } from '../composables/context';

withDefaults(defineProps<FieldDescriptionProps>(), { as: 'p' });
const api = injectFieldContext();
const { description } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="description">
    <slot :props="description" />
  </TemplateMerge>
  <p v-else-if="as === 'p'" v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </p>
  <component :is="as" v-else v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </component>
</template>

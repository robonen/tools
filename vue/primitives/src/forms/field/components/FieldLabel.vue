<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Accessible `<label>` auto-linked via `for` to its `FieldRoot` control. */
export interface FieldLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFieldContext } from '../composables/context';

withDefaults(defineProps<FieldLabelProps>(), { as: 'label' });
const api = injectFieldContext();
const { label } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <label v-else-if="as === 'label'" v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </label>
  <component :is="as" v-else v-bind="label" :ref="label.ref">
    <slot :props="label" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button appending a new entry inside `RepeaterRoot`. */
export interface RepeaterAddProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRepeaterContext } from '../composables/context';

withDefaults(defineProps<RepeaterAddProps>(), { as: 'button' });
const api = injectRepeaterContext();
const { add } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="add">
    <slot :props="add" :disabled="!api.canAdd.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="add" :ref="add.ref">
    <slot :props="add" :disabled="!api.canAdd.value" />
  </button>
  <component :is="as" v-else v-bind="add" :ref="add.ref">
    <slot :props="add" :disabled="!api.canAdd.value" />
  </component>
</template>

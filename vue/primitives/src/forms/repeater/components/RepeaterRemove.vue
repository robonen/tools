<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button removing its parent `RepeaterItem`. */
export interface RepeaterRemoveProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRepeaterItemContext } from '../composables/context';

withDefaults(defineProps<RepeaterRemoveProps>(), { as: 'button' });
const api = injectRepeaterItemContext();
const { remove } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="remove">
    <slot :props="remove" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="remove" :ref="remove.ref">
    <slot :props="remove" />
  </button>
  <component :is="as" v-else v-bind="remove" :ref="remove.ref">
    <slot :props="remove" />
  </component>
</template>

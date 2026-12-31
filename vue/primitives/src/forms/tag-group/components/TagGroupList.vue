<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Container (`role="listbox"`) holding `TagGroupItem` elements inside `TagGroupRoot`. */
export interface TagGroupListProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTagGroupContext } from '../composables/context';

withDefaults(defineProps<TagGroupListProps>(), { as: 'div' });
const api = injectTagGroupContext();
const { list } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="list">
    <slot :props="list" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </div>
  <component :is="as" v-else v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </component>
</template>

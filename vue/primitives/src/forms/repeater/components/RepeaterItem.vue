<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Individual entry inside `RepeaterRoot` exposing remove and move-up/down actions. */
export interface RepeaterItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  index: number;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRepeaterContext, provideRepeaterItemContext } from '../composables/context';
import { useRepeaterItem } from '../composables/useRepeater';

const props = withDefaults(defineProps<RepeaterItemProps>(), { as: 'div' });
const repeater = injectRepeaterContext();
const api = useRepeaterItem({ repeater, index: () => props.index });

provideRepeaterItemContext(api);
const { item, remove, moveUp, moveDown } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :remove="remove" :move-up="moveUp" :move-down="moveDown" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="item">
    <slot :props="item" :remove="remove" :move-up="moveUp" :move-down="moveDown" />
  </div>
  <component :is="as" v-else v-bind="item">
    <slot :props="item" :remove="remove" :move-up="moveUp" :move-down="moveDown" />
  </component>
</template>

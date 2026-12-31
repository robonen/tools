<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button navigating to the previous month page in `RangeCalendarRoot`. */
export interface RangeCalendarPrevProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRangeCalendarContext } from '../composables/context';

withDefaults(defineProps<RangeCalendarPrevProps>(), { as: 'button' });
const api = injectRangeCalendarContext();
const { prev } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="prev">
    <slot :props="prev" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="prev" :ref="prev.ref">
    <slot :props="prev" />
  </button>
  <component :is="as" v-else v-bind="prev" :ref="prev.ref">
    <slot :props="prev" />
  </component>
</template>

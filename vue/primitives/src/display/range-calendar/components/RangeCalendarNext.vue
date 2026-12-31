<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button navigating to the next month page in `RangeCalendarRoot`. */
export interface RangeCalendarNextProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRangeCalendarContext } from '../composables/context';

withDefaults(defineProps<RangeCalendarNextProps>(), { as: 'button' });
const api = injectRangeCalendarContext();
const { next } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="next">
    <slot :props="next" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="next" :ref="next.ref">
    <slot :props="next" />
  </button>
  <component :is="as" v-else v-bind="next" :ref="next.ref">
    <slot :props="next" />
  </component>
</template>

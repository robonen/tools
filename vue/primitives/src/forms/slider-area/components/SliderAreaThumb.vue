<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Focusable 2D slider thumb inside `SliderAreaRoot`. */
export interface SliderAreaThumbProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSliderAreaContext } from '../composables/context';

withDefaults(defineProps<SliderAreaThumbProps>(), { as: 'span' });
const api = injectSliderAreaContext();
defineExpose({ element: api.thumbElement });
const { thumb } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :value="api.value.value" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="api.value.value" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="api.value.value" />
  </component>
</template>

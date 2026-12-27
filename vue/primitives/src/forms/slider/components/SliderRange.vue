<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The filled part of the track: from the start to the thumb, or between the lowest and highest thumbs of a range. Positioned with `left`/`right` (`top`/`bottom` when vertical) in percent; give it `position: absolute` inside the track.
 */
export interface SliderRangeProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSliderContext } from '../composables/context';

const { as = 'span' } = defineProps<SliderRangeProps>();

const { parts: { range } } = injectSliderContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="range">
    <slot :props="range" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="range" :ref="range.ref">
    <slot :props="range" />
  </span>
  <component :is="as" v-else v-bind="range" :ref="range.ref">
    <slot :props="range" />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The rail the thumbs travel along; pointer positions are measured on it. Put the `SliderRange` inside it, and the thumbs inside it or next to it.
 */
export interface SliderTrackProps extends /* @vue-ignore */ PrimitiveAttributes {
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

const { as = 'span' } = defineProps<SliderTrackProps>();

const { parts: { track } } = injectSliderContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="track">
    <slot :props="track" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </span>
  <component :is="as" v-else v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </component>
</template>

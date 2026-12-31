<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Scrollable viewport container inside `CarouselRoot` handling snap scrolling
 * and pointer drag gestures.
 */
export interface CarouselViewportProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';

withDefaults(defineProps<CarouselViewportProps>(), {
  as: 'div',
});

const api = injectCarouselContext();
defineExpose({ element: api.viewportElement });
const { viewport } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </div>
  <component :is="as" v-else v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </component>
</template>

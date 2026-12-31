<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Flex container holding standard `CarouselSlide` items inside `CarouselViewport`.
 */
export interface CarouselTrackProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';

withDefaults(defineProps<CarouselTrackProps>(), {
  as: 'div',
});

const api = injectCarouselContext();
const { track } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="track">
    <slot :props="track" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </div>
  <component :is="as" v-else v-bind="track" :ref="track.ref">
    <slot :props="track" />
  </component>
</template>

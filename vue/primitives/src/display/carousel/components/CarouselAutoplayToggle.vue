<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Toggle button starting or pausing autoplay rotation in `CarouselRoot`. */
export interface CarouselAutoplayToggleProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';

withDefaults(defineProps<CarouselAutoplayToggleProps>(), {
  as: 'button',
});

const api = injectCarouselContext();
const { autoplayToggle } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="autoplayToggle">
    <slot :props="autoplayToggle" :is-playing="api.isPlaying.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="autoplayToggle" :ref="autoplayToggle.ref">
    <slot :props="autoplayToggle" :is-playing="api.isPlaying.value" />
  </button>
  <component :is="as" v-else v-bind="autoplayToggle" :ref="autoplayToggle.ref">
    <slot :props="autoplayToggle" :is-playing="api.isPlaying.value" />
  </component>
</template>

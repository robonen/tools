<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Individual slide inside `CarouselTrack` with WAI-ARIA `aria-roledescription="slide"`.
 */
export interface CarouselSlideProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Optional explicit 0-based index. */
  index?: number;
  /** Optional explicit DOM id. */
  id?: string;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';
import { useCarouselSlide } from '../composables/useCarousel';

const props = withDefaults(defineProps<CarouselSlideProps>(), {
  index: undefined,
  id: undefined,
  as: 'div',
});

const carousel = injectCarouselContext();
const api = useCarouselSlide({
  carousel,
  index: () => props.index,
  id: () => props.id,
});

defineExpose({
  element: api.element,
  index: api.index,
  isActive: api.isActive,
});
const { slide } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="slide">
    <slot :props="slide" :index="api.index.value" :is-active="api.isActive.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="slide" :ref="slide.ref">
    <slot :props="slide" :index="api.index.value" :is-active="api.isActive.value" />
  </div>
  <component :is="as" v-else v-bind="slide" :ref="slide.ref">
    <slot :props="slide" :index="api.index.value" :is-active="api.isActive.value" />
  </component>
</template>

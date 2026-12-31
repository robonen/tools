<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Indicator button jumping directly to `index` inside `CarouselRoot`. */
export interface CarouselIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Target 0-based slide index. */
  index: number;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';
import { useCarouselIndicator } from '../composables/useCarousel';

const props = withDefaults(defineProps<CarouselIndicatorProps>(), {
  as: 'button',
});

const carousel = injectCarouselContext();
const api = useCarouselIndicator({
  carousel,
  index: () => props.index,
});

defineExpose({ element: api.element, isActive: api.isActive });
const { indicator } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="indicator">
    <slot :props="indicator" :is-active="api.isActive.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" :is-active="api.isActive.value" />
  </button>
  <component :is="as" v-else v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" :is-active="api.isActive.value" />
  </component>
</template>

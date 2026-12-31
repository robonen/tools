<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Fenwick-tree virtualized slide track inside `CarouselViewport`. Mounts only
 * visible slides + `overscan`, supporting 10,000+ slides with O(log N) navigation.
 */
export interface CarouselVirtualizerProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Full slide dataset. */
  items: readonly T[];
  /** Estimated slide size along the scroll axis (px) or per-item estimator. @default 300 */
  estimateSize?: number | ((item: T, index: number) => number);
  /** Extra slides rendered outside the viewport window. @default 3 */
  overscan?: number;
  /** Virtual gap between slides (px). @default 0 */
  gap?: number;
  /** Stable key extractor for dynamic datasets. */
  getItemKey?: (item: T, index: number) => PropertyKey;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = unknown">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';
import { useCarouselVirtualizer } from '../composables/useCarousel';

const props = withDefaults(defineProps<CarouselVirtualizerProps<T>>(), {
  estimateSize: 300,
  overscan: 3,
  gap: 0,
  getItemKey: undefined,
  as: 'div',
});

const carousel = injectCarouselContext();
const api = useCarouselVirtualizer<T>({
  carousel,
  items: () => props.items,
  estimateSize: props.estimateSize,
  overscan: props.overscan,
  gap: props.gap,
  getItemKey: props.getItemKey,
});

defineExpose({
  totalSize: api.totalSize,
  range: api.range,
  scrollTo: api.scrollTo,
});

const { wrapper } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="wrapper">
    <slot :props="wrapper" :items="api.items.value" :total-size="api.totalSize.value" :range="api.range.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="wrapper">
    <div
      v-for="entry in api.items.value"
      :key="entry.key"
      :ref="entry.props.ref"
      role="group"
      aria-roledescription="slide"
      :aria-label="entry.props['aria-label']"
      data-carousel-slide=""
      :data-index="entry.index"
      :data-active="entry.props['data-active']"
      :style="entry.props.style"
    >
      <slot :item="entry.data" :index="entry.index" :is-active="entry.isActive" :props="entry.props" />
    </div>
  </div>
  <component :is="as" v-else v-bind="wrapper">
    <div
      v-for="entry in api.items.value"
      :key="entry.key"
      :ref="entry.props.ref"
      role="group"
      aria-roledescription="slide"
      :aria-label="entry.props['aria-label']"
      data-carousel-slide=""
      :data-index="entry.index"
      :data-active="entry.props['data-active']"
      :style="entry.props.style"
    >
      <slot :item="entry.data" :index="entry.index" :is-active="entry.isActive" :props="entry.props" />
    </div>
  </component>
</template>

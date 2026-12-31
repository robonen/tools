<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { CarouselOrientation } from '../../composables/useCarousel';
import { ref } from 'vue';
import { useCarousel, useCarouselIndicator, useCarouselSlide, useCarouselVirtualizer } from '../../index';

const props = withDefaults(defineProps<{
  orientation?: CarouselOrientation;
  dir?: Direction;
  loop?: boolean;
  disabled?: boolean;
  virtualized?: boolean;
}>(), {
  orientation: 'horizontal',
  dir: 'ltr',
  loop: false,
  disabled: false,
  virtualized: false,
});

const active = ref(0);
const virtualItems = Array.from({ length: 5000 }, (_, i) => `Virtual #${i + 1}`);

const carousel = useCarousel({
  modelValue: active,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  onChange: (idx) => {
    active.value = idx;
  },
});

const virtualizer = props.virtualized
  ? useCarouselVirtualizer({ carousel, items: virtualItems, estimateSize: 150, overscan: 2 })
  : null;

const slides = props.virtualized
  ? []
  : [0, 1, 2, 3].map(() => useCarouselSlide({ carousel }));
const indicators = props.virtualized
  ? []
  : [0, 1, 2, 3].map(index => useCarouselIndicator({ carousel, index }));

const { root, viewport, track, prev, next, status } = carousel.parts;
</script>

<template>
  <div>
    <div v-bind="root" :ref="root.ref" aria-label="Photo gallery">
      <button v-bind="prev" :ref="prev.ref" class="prev">
        Prev
      </button>
      <button v-bind="next" :ref="next.ref" class="next">
        Next
      </button>

      <div v-bind="viewport" :ref="viewport.ref" style="width: 300px; height: 120px;">
        <div v-if="virtualizer" v-bind="virtualizer.parts.wrapper.value">
          <div
            v-for="entry in virtualizer.items.value"
            :key="entry.key"
            v-bind="entry.props"
            :ref="entry.props.ref"
          >
            <div style="width: 150px; height: 100px;">
              {{ entry.data }}
            </div>
          </div>
        </div>
        <div v-else v-bind="track" :ref="track.ref">
          <div
            v-for="(s, idx) in slides"
            :key="idx"
            v-bind="s.parts.slide.value"
            :ref="s.parts.slide.value.ref"
            style="width: 300px; height: 120px;"
          >
            Slide {{ idx + 1 }}
          </div>
        </div>
      </div>

      <div v-if="!props.virtualized">
        <button
          v-for="(ind, idx) in indicators"
          :key="idx"
          v-bind="ind.parts.indicator.value"
          :ref="ind.parts.indicator.value.ref"
        >
          {{ idx + 1 }}
        </button>
      </div>
      <span v-bind="status">{{ carousel.statusText.value }}</span>
    </div>
    <output>{{ active }}</output>
  </div>
</template>

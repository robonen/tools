<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { CarouselOrientation } from '../../composables/useCarousel';
import { ref } from 'vue';
import {
  CarouselIndicator,
  CarouselNext,
  CarouselPrev,
  CarouselRoot,
  CarouselSlide,
  CarouselTrack,
  CarouselViewport,
  CarouselVirtualizer,
} from '../../index';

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
</script>

<template>
  <div>
    <CarouselRoot
      v-model="active"
      aria-label="Photo gallery"
      :orientation="props.orientation"
      :dir="props.dir"
      :loop="props.loop"
      :disabled="props.disabled"
    >
      <CarouselPrev class="prev">
        Prev
      </CarouselPrev>
      <CarouselNext class="next">
        Next
      </CarouselNext>

      <CarouselViewport style="width: 300px; height: 120px;">
        <CarouselVirtualizer
          v-if="props.virtualized"
          :items="virtualItems"
          :estimate-size="150"
          :overscan="2"
          v-slot="{ item }"
        >
          <div style="width: 150px; height: 100px;">
            {{ item }}
          </div>
        </CarouselVirtualizer>
        <CarouselTrack v-else>
          <CarouselSlide v-for="n in 4" :key="n" style="width: 300px; height: 120px;">
            Slide {{ n }}
          </CarouselSlide>
        </CarouselTrack>
      </CarouselViewport>

      <div v-if="!props.virtualized">
        <CarouselIndicator v-for="i in 4" :key="i" :index="i - 1">
          {{ i }}
        </CarouselIndicator>
      </div>
    </CarouselRoot>
    <output>{{ active }}</output>
  </div>
</template>

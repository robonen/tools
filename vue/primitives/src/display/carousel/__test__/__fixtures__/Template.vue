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
      as="template"
      :orientation="props.orientation"
      :dir="props.dir"
      :loop="props.loop"
      :disabled="props.disabled"
      v-slot="{ props: rootProps }"
    >
      <section v-bind="rootProps" :ref="rootProps.ref" aria-label="Photo gallery">
        <CarouselPrev as="template" v-slot="{ props: prevProps }">
          <button v-bind="prevProps" :ref="prevProps.ref" class="prev">
            Prev
          </button>
        </CarouselPrev>
        <CarouselNext as="template" v-slot="{ props: nextProps }">
          <button v-bind="nextProps" :ref="nextProps.ref" class="next">
            Next
          </button>
        </CarouselNext>

        <CarouselViewport as="template" v-slot="{ props: vpProps }">
          <div v-bind="vpProps" :ref="vpProps.ref" style="width: 300px; height: 120px;">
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
            <CarouselTrack v-else as="template" v-slot="{ props: trackProps }">
              <div v-bind="trackProps" :ref="trackProps.ref">
                <CarouselSlide
                  v-for="n in 4"
                  :key="n"
                  as="template"
                  v-slot="{ props: slideProps }"
                >
                  <div v-bind="slideProps" :ref="slideProps.ref" style="width: 300px; height: 120px;">
                    Slide {{ n }}
                  </div>
                </CarouselSlide>
              </div>
            </CarouselTrack>
          </div>
        </CarouselViewport>

        <div v-if="!props.virtualized">
          <CarouselIndicator
            v-for="i in 4"
            :key="i"
            as="template"
            :index="i - 1"
            v-slot="{ props: indProps }"
          >
            <button v-bind="indProps" :ref="indProps.ref">
              {{ i }}
            </button>
          </CarouselIndicator>
        </div>
      </section>
    </CarouselRoot>
    <output>{{ active }}</output>
  </div>
</template>

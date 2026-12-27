<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { AlphaSliderDirection, AlphaSliderOrientation } from '../../composables/useAlphaSlider';
import { shallowRef } from 'vue';
import AlphaSliderRoot from '../../components/AlphaSliderRoot.vue';
import AlphaSliderThumb from '../../components/AlphaSliderThumb.vue';

const props = withDefaults(defineProps<{
  defaultValue?: HSVA;
  step?: number;
  largeStep?: number;
  orientation?: AlphaSliderOrientation;
  dir?: AlphaSliderDirection;
  inverted?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  name?: string;
}>(), {
  defaultValue: () => ({ h: 200, s: 0.6, v: 0.8, a: 0.5 }),
  step: 0.05,
  largeStep: 4,
  orientation: 'horizontal',
  dir: undefined,
  inverted: false,
  disabled: false,
  readonly: false,
  name: undefined,
});

const lastEmitted = shallowRef<HSVA>(props.defaultValue);
</script>

<template>
  <form aria-label="Alpha form" @submit.prevent>
    <AlphaSliderRoot
      v-slot="{ alpha }"
      :default-value="defaultValue"
      :step="step"
      :large-step="largeStep"
      :orientation="orientation"
      :dir="dir"
      :inverted="inverted"
      :disabled="disabled"
      :readonly="readonly"
      :name="name"
      class="alpha-rail"
      style="position: relative; display: block; width: 200px; height: 20px;"
      @update:model-value="lastEmitted = $event"
    >
      <AlphaSliderThumb style="position: absolute; width: 12px; height: 12px;" />
      <output>{{ alpha.toFixed(2) }}</output>
    </AlphaSliderRoot>
    <span data-emitted hidden>{{ `${lastEmitted.h},${lastEmitted.s},${lastEmitted.v},${lastEmitted.a}` }}</span>
  </form>
</template>

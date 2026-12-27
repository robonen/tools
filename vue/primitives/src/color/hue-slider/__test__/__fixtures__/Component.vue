<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { HueSliderDirection, HueSliderOrientation } from '../../composables/useHueSlider';
import { shallowRef } from 'vue';
import HueSliderRoot from '../../components/HueSliderRoot.vue';
import HueSliderThumb from '../../components/HueSliderThumb.vue';

const props = withDefaults(defineProps<{
  defaultValue?: HSVA;
  step?: number;
  largeStep?: number;
  orientation?: HueSliderOrientation;
  dir?: HueSliderDirection;
  inverted?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  name?: string;
}>(), {
  defaultValue: () => ({ h: 120, s: 0.7, v: 0.8, a: 1 }),
  step: 5,
  largeStep: 10,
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
  <form aria-label="Hue form" @submit.prevent>
    <HueSliderRoot
      v-slot="{ hue }"
      :default-value="defaultValue"
      :step="step"
      :large-step="largeStep"
      :orientation="orientation"
      :dir="dir"
      :inverted="inverted"
      :disabled="disabled"
      :readonly="readonly"
      :name="name"
      class="hue-rail"
      style="position: relative; display: block; width: 200px; height: 20px;"
      @update:model-value="lastEmitted = $event"
    >
      <HueSliderThumb style="position: absolute; width: 12px; height: 12px;" />
      <output>{{ Math.round(hue) }}</output>
    </HueSliderRoot>
    <span data-emitted hidden>{{ `${lastEmitted.h},${lastEmitted.s},${lastEmitted.v},${lastEmitted.a}` }}</span>
  </form>
</template>

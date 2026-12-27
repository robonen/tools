<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { AlphaSliderDirection, AlphaSliderOrientation } from '../../composables/useAlphaSlider';
import { shallowRef } from 'vue';
import { useAlphaSlider, useAlphaSliderThumb } from '../../composables/useAlphaSlider';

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

const color = shallowRef<HSVA>(props.defaultValue);

const slider = useAlphaSlider({
  defaultValue: props.defaultValue,
  step: () => props.step,
  largeStep: () => props.largeStep,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  onChange: (next) => {
    color.value = next;
  },
});

const { alpha, hasInput, parts: { root, input } } = slider;
const { parts: { thumb } } = useAlphaSliderThumb({ slider });
</script>

<template>
  <form aria-label="Alpha form" @submit.prevent>
    <span
      v-bind="root"
      :ref="root.ref"
      class="alpha-rail"
      style="position: relative; display: block; width: 200px; height: 20px;"
    >
      <span
        v-bind="thumb"
        :ref="thumb.ref"
        style="position: absolute; width: 12px; height: 12px;"
      />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </span>
    <output>{{ alpha.toFixed(2) }}</output>
  </form>
</template>

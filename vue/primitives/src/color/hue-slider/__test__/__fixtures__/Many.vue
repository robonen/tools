<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import { shallowRef } from 'vue';
import HueSliderRoot from '../../components/HueSliderRoot.vue';
import HueSliderThumb from '../../components/HueSliderThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const colorA: HSVA = { h: 60, s: 1, v: 1, a: 1 };
const colorB: HSVA = { h: 240, s: 1, v: 1, a: 1 };
const current = shallowRef<HSVA>(colorA);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="current = current === colorA ? colorB : colorA"
    >
      Flip
    </button>
    <HueSliderRoot
      v-for="i in n"
      :key="i"
      :model-value="current"
    >
      <HueSliderThumb aria-label="Hue" />
    </HueSliderRoot>
  </div>
</template>

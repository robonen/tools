<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import { shallowRef } from 'vue';
import AlphaSliderRoot from '../../components/AlphaSliderRoot.vue';
import AlphaSliderThumb from '../../components/AlphaSliderThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const colorA: HSVA = { h: 145, s: 0.85, v: 0.8, a: 0.25 };
const colorB: HSVA = { h: 145, s: 0.85, v: 0.8, a: 0.85 };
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
    <AlphaSliderRoot
      v-for="i in n"
      :key="i"
      :model-value="current"
    >
      <AlphaSliderThumb aria-label="Alpha" />
    </AlphaSliderRoot>
  </div>
</template>

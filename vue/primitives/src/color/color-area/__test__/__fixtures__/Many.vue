<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import { shallowRef } from 'vue';
import ColorAreaRoot from '../../components/ColorAreaRoot.vue';
import ColorAreaThumb from '../../components/ColorAreaThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const colorA: HSVA = { h: 265, s: 0.25, v: 0.85, a: 1 };
const colorB: HSVA = { h: 265, s: 0.75, v: 0.35, a: 1 };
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
    <ColorAreaRoot
      v-for="i in n"
      :key="i"
      :model-value="current"
    >
      <ColorAreaThumb aria-label="Saturation and brightness" />
    </ColorAreaRoot>
  </div>
</template>

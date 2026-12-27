<script setup lang="ts">
import type { LevelsValue } from '../../composables/utils';
import { shallowRef } from 'vue';
import LevelsRoot from '../../components/LevelsRoot.vue';
import LevelsThumb from '../../components/LevelsThumb.vue';
import LevelsTrack from '../../components/LevelsTrack.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const valA: LevelsValue = { black: 20, gamma: 1, white: 235, outputBlack: 0, outputWhite: 255 };
const valB: LevelsValue = { black: 40, gamma: 1.4, white: 210, outputBlack: 10, outputWhite: 245 };
const current = shallowRef<LevelsValue>(valA);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="current = current === valA ? valB : valA"
    >
      Flip
    </button>
    <LevelsRoot
      v-for="i in n"
      :key="i"
      :model-value="current"
    >
      <LevelsTrack>
        <LevelsThumb kind="black" />
        <LevelsThumb kind="gamma" />
        <LevelsThumb kind="white" />
      </LevelsTrack>
    </LevelsRoot>
  </div>
</template>

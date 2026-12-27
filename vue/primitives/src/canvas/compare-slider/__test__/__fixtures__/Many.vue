<script setup lang="ts">
import { shallowRef } from 'vue';
import CompareSliderAfter from '../../components/CompareSliderAfter.vue';
import CompareSliderBefore from '../../components/CompareSliderBefore.vue';
import CompareSliderDivider from '../../components/CompareSliderDivider.vue';
import CompareSliderHandle from '../../components/CompareSliderHandle.vue';
import CompareSliderRoot from '../../components/CompareSliderRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const position = shallowRef(35);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="position = position === 35 ? 70 : 35"
    >
      Flip
    </button>
    <CompareSliderRoot
      v-for="i in n"
      :key="i"
      :position="position"
    >
      <CompareSliderBefore />
      <CompareSliderAfter />
      <CompareSliderDivider />
      <CompareSliderHandle aria-label="Compare" />
    </CompareSliderRoot>
  </div>
</template>

<script setup lang="ts">
import type { CompareSliderDirection, CompareSliderOrientation } from '../../composables/useCompareSlider';
import { shallowRef } from 'vue';
import CompareSliderAfter from '../../components/CompareSliderAfter.vue';
import CompareSliderBefore from '../../components/CompareSliderBefore.vue';
import CompareSliderDivider from '../../components/CompareSliderDivider.vue';
import CompareSliderHandle from '../../components/CompareSliderHandle.vue';
import CompareSliderRoot from '../../components/CompareSliderRoot.vue';

withDefaults(defineProps<{
  defaultPosition?: number;
  orientation?: CompareSliderOrientation;
  dir?: CompareSliderDirection;
  inverted?: boolean;
  disabled?: boolean;
  hover?: boolean;
  name?: string;
}>(), {
  defaultPosition: 40,
  orientation: 'horizontal',
  dir: undefined,
  inverted: false,
  disabled: false,
  hover: false,
  name: undefined,
});

const committed = shallowRef<number | null>(null);
</script>

<template>
  <form>
    <CompareSliderRoot
      v-slot="{ position }"
      :default-position="defaultPosition"
      :orientation="orientation"
      :dir="dir"
      :inverted="inverted"
      :disabled="disabled"
      :hover="hover"
      :name="name"
      :keyboard-step="5"
      :keyboard-large-step="10"
      class="compare-box"
      style="width: 200px; height: 100px;"
      @position-commit="committed = $event"
    >
      <CompareSliderBefore>Before</CompareSliderBefore>
      <CompareSliderAfter>After</CompareSliderAfter>
      <CompareSliderDivider />
      <CompareSliderHandle style="top: 0; width: 16px; height: 16px;" />
      <output>{{ Math.round(position) }}</output>
    </CompareSliderRoot>
    <span data-committed>{{ committed ?? '' }}</span>
  </form>
</template>

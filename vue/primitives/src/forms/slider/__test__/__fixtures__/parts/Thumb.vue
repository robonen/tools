<script setup lang="ts">
import type { UseSliderReturn } from '../../../composables/useSlider';
import { computed } from 'vue';
import { useSliderThumb } from '../../../composables/useSliderThumb';

const { slider, label } = defineProps<{ slider: UseSliderReturn; label?: string }>();

const { parts: { thumb, input }, hasInput } = useSliderThumb({ slider, labelled: () => label !== undefined });
// The fixture's own name, else the thumb's default one (an undefined attribute would remove it).
const name = computed(() => label ?? thumb.value['aria-label'] as string | undefined);
</script>

<template>
  <span v-bind="thumb" :ref="thumb.ref" class="thumb" style="position: absolute; display: block; width: 10px; height: 10px" :aria-label="name">
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </span>
</template>

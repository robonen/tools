<script setup lang="ts">
import { ref } from 'vue';
import NumberFieldDecrement from '../../components/NumberFieldDecrement.vue';
import NumberFieldIncrement from '../../components/NumberFieldIncrement.vue';
import NumberFieldInput from '../../components/NumberFieldInput.vue';
import NumberFieldRoot from '../../components/NumberFieldRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const value = ref(0);
</script>

<template>
  <button data-flip type="button" @click="value = (value + 1) % 100">
    Next
  </button>
  <NumberFieldRoot v-for="i in n" :key="i" :model-value="value" :min="0" :max="100">
    <NumberFieldDecrement>-</NumberFieldDecrement>
    <NumberFieldInput :aria-label="`Field ${i}`" />
    <NumberFieldIncrement>+</NumberFieldIncrement>
  </NumberFieldRoot>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import RadioGroupItem from '../../components/RadioGroupItem.vue';
import RadioGroupRoot from '../../components/RadioGroupRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const selected = ref<number | undefined>(0);
</script>

<template>
  <button data-flip type="button" @click="selected = ((selected ?? 0) + 1) % n">
    Next
  </button>
  <RadioGroupRoot v-model="selected" aria-label="Many">
    <RadioGroupItem v-for="i in n" :key="i" :value="i - 1" :aria-label="`Item ${i}`" />
  </RadioGroupRoot>
</template>

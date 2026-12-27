<script setup lang="ts">
import { ref } from 'vue';
import ToggleGroupItem from '../../components/ToggleGroupItem.vue';
import ToggleGroupRoot from '../../components/ToggleGroupRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const selected = ref<number | undefined>(0);
</script>

<template>
  <button data-flip type="button" @click="selected = ((selected ?? 0) + 1) % n">
    Next
  </button>
  <ToggleGroupRoot v-model="selected" aria-label="Many">
    <ToggleGroupItem v-for="i in n" :key="i" :value="i - 1" :aria-label="`Item ${i}`" />
  </ToggleGroupRoot>
</template>

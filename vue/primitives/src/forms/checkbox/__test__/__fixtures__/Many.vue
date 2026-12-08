<script setup lang="ts">
import { ref } from 'vue';
import CheckboxIndicator from '../../components/CheckboxIndicator.vue';
import CheckboxRoot from '../../components/CheckboxRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const all = ref(false);
</script>

<template>
  <button data-flip type="button" @click="all = !all">
    Flip
  </button>
  <CheckboxRoot v-for="i in n" :key="i" :model-value="all" :aria-label="`Checkbox ${i}`">
    <CheckboxIndicator>✓</CheckboxIndicator>
  </CheckboxRoot>
</template>

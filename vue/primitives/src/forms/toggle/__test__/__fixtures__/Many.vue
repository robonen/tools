<script setup lang="ts">
import { ref } from 'vue';
import Toggle from '../../components/Toggle.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const all = ref(false);
</script>

<template>
  <button data-flip type="button" @click="all = !all">
    Flip
  </button>
  <Toggle v-for="i in n" :key="i" :model-value="all" :aria-label="`Toggle ${i}`" />
</template>

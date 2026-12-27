<script setup lang="ts">
import { shallowRef } from 'vue';
import ProgressIndicator from '../../components/ProgressIndicator.vue';
import ProgressRoot from '../../components/ProgressRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const done = shallowRef(false);
</script>

<template>
  <button data-flip type="button" @click="done = !done">
    Flip
  </button>
  <ProgressRoot
    v-for="i in n"
    :key="i"
    :model-value="done ? 100 : 35"
    accessible-label="Task progress"
  >
    <ProgressIndicator />
  </ProgressRoot>
</template>

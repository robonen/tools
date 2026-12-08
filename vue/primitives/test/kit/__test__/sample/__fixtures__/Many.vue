<script setup lang="ts">
import { ref } from 'vue';
import SampleSwitchRoot from '../components/SampleSwitchRoot.vue';
import SampleSwitchThumb from '../components/SampleSwitchThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const all = ref(false);
</script>

<template>
  <button data-flip type="button" @click="all = !all">
    Flip
  </button>
  <SampleSwitchRoot v-for="i in n" :key="i" :model-value="all" :aria-label="`Switch ${i}`">
    <SampleSwitchThumb />
  </SampleSwitchRoot>
</template>

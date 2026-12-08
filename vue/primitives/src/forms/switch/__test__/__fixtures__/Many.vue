<script setup lang="ts">
import { ref } from 'vue';
import SwitchRoot from '../../components/SwitchRoot.vue';
import SwitchThumb from '../../components/SwitchThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const all = ref(false);
</script>

<template>
  <button data-flip type="button" @click="all = !all">
    Flip
  </button>
  <SwitchRoot v-for="i in n" :key="i" :model-value="all" :aria-label="`Switch ${i}`">
    <SwitchThumb />
  </SwitchRoot>
</template>

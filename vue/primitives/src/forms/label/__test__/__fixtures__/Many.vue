<script setup lang="ts">
import { ref } from 'vue';
import Label from '../../components/Label.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const target = ref('a');
</script>

<template>
  <button data-flip type="button" @click="target = target === 'a' ? 'b' : 'a'">
    Next
  </button>
  <template v-for="i in n" :key="i">
    <Label :for="`${target}${i}`">Field {{ i }}</Label>
    <input :id="`a${i}`">
  </template>
</template>

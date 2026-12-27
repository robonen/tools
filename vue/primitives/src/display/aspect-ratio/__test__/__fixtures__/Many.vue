<script setup lang="ts">
import { shallowRef } from 'vue';
import AspectRatio from '../../components/AspectRatio.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const wide = shallowRef(true);
</script>

<template>
  <button data-flip type="button" @click="wide = !wide">
    Flip
  </button>
  <AspectRatio
    v-for="i in n"
    :key="i"
    :ratio="wide ? 16 / 9 : 4 / 3"
    class="bench-frame"
  >
    <span>Frame {{ i }}</span>
  </AspectRatio>
</template>

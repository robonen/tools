<script setup lang="ts">
import { ref } from 'vue';
import PopoverContent from '../../components/PopoverContent.vue';
import PopoverPortal from '../../components/PopoverPortal.vue';
import PopoverRoot from '../../components/PopoverRoot.vue';
import PopoverTrigger from '../../components/PopoverTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <PopoverRoot v-for="i in n" :key="i">
    <PopoverTrigger>{{ flipped ? 'Filter' : 'Sort' }} {{ i }}</PopoverTrigger>
    <PopoverPortal>
      <PopoverContent>Options {{ i }}</PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

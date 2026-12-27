<script setup lang="ts">
import { ref } from 'vue';
import TooltipContent from '../../components/TooltipContent.vue';
import TooltipPortal from '../../components/TooltipPortal.vue';
import TooltipProvider from '../../components/TooltipProvider.vue';
import TooltipRoot from '../../components/TooltipRoot.vue';
import TooltipTrigger from '../../components/TooltipTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <TooltipProvider>
    <TooltipRoot v-for="i in n" :key="i">
      <TooltipTrigger>{{ flipped ? 'Undo' : 'Redo' }} {{ i }}</TooltipTrigger>
      <TooltipPortal>
        <TooltipContent>Action {{ i }}</TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

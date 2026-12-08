<script setup lang="ts">
import { ref } from 'vue';
import CollapsibleContent from '../../components/CollapsibleContent.vue';
import CollapsibleRoot from '../../components/CollapsibleRoot.vue';
import CollapsibleTrigger from '../../components/CollapsibleTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const all = ref(false);
</script>

<template>
  <button data-flip type="button" @click="all = !all">
    Flip
  </button>
  <CollapsibleRoot v-for="i in n" :key="i" :open="all">
    <CollapsibleTrigger>Section {{ i }}</CollapsibleTrigger>
    <CollapsibleContent>
      <p>Body {{ i }}</p>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

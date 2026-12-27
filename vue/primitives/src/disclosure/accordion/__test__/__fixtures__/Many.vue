<script setup lang="ts">
import { ref } from 'vue';
import AccordionContent from '../../components/AccordionContent.vue';
import AccordionHeader from '../../components/AccordionHeader.vue';
import AccordionItem from '../../components/AccordionItem.vue';
import AccordionRoot from '../../components/AccordionRoot.vue';
import AccordionTrigger from '../../components/AccordionTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const open = ref('a');
</script>

<template>
  <button data-flip type="button" @click="open = open === 'a' ? 'b' : 'a'">
    Next
  </button>
  <AccordionRoot v-for="i in n" :key="i" :model-value="open">
    <AccordionItem v-for="v in ['a', 'b', 'c']" :key="v" :value="v">
      <AccordionHeader>
        <AccordionTrigger>Section {{ v }}</AccordionTrigger>
      </AccordionHeader>
      <AccordionContent>Body {{ v }}</AccordionContent>
    </AccordionItem>
  </AccordionRoot>
</template>

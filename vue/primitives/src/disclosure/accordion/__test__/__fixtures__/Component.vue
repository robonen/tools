<script setup lang="ts">
import { ref } from 'vue';
import AccordionContent from '../../components/AccordionContent.vue';
import AccordionHeader from '../../components/AccordionHeader.vue';
import AccordionItem from '../../components/AccordionItem.vue';
import AccordionRoot from '../../components/AccordionRoot.vue';
import AccordionTrigger from '../../components/AccordionTrigger.vue';

const { defaultValue, type, collapsible = false, disabled = false, orientation = 'vertical', dir, loop = true, unmountOnHide = true, disabledItem } = defineProps<{ defaultValue?: string | string[]; type?: 'single' | 'multiple'; collapsible?: boolean; disabled?: boolean; orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl'; loop?: boolean; unmountOnHide?: boolean; disabledItem?: string }>();
const sections = [
  { value: 'shipping', title: 'Shipping', body: 'Ships in three days.' },
  { value: 'returns', title: 'Returns', body: 'Thirty days to return.' },
  { value: 'warranty', title: 'Warranty', body: 'Two years of cover.' },
];
const model = ref(defaultValue);
</script>

<template>
  <AccordionRoot v-model="model" :default-value="defaultValue" :type="type" :collapsible="collapsible" :disabled="disabled" :orientation="orientation" :dir="dir" :loop="loop" :unmount-on-hide="unmountOnHide">
    <AccordionItem v-for="section in sections" :key="section.value" :value="section.value" :disabled="disabledItem === section.value">
      <AccordionHeader>
        <AccordionTrigger>{{ section.title }}</AccordionTrigger>
      </AccordionHeader>
      <AccordionContent class="ac">
        <p>{{ section.body }}</p>
      </AccordionContent>
    </AccordionItem>
  </AccordionRoot>
  <output data-value>{{ JSON.stringify(model ?? null) }}</output>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { useAccordion } from '../../composables/useAccordion';
import Section from './parts/Section.vue';

const { defaultValue, type, collapsible = false, disabled = false, orientation = 'vertical', dir, loop = true, unmountOnHide = true, disabledItem } = defineProps<{ defaultValue?: string | string[]; type?: 'single' | 'multiple'; collapsible?: boolean; disabled?: boolean; orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl'; loop?: boolean; unmountOnHide?: boolean; disabledItem?: string }>();
const sections = [
  { value: 'shipping', title: 'Shipping', body: 'Ships in three days.' },
  { value: 'returns', title: 'Returns', body: 'Thirty days to return.' },
  { value: 'warranty', title: 'Warranty', body: 'Two years of cover.' },
];
const model = ref(defaultValue);

const accordion = useAccordion({ modelValue: model, type, collapsible, disabled: () => disabled, orientation, dir, loop, unmountOnHide });
const { root } = accordion.parts;
</script>

<template>
  <div v-bind="root" :ref="root.ref">
    <Section v-for="section in sections" :key="section.value" :accordion="accordion" v-bind="section" :disabled="disabledItem === section.value" />
  </div>
  <output data-value>{{ JSON.stringify(model ?? null) }}</output>
</template>

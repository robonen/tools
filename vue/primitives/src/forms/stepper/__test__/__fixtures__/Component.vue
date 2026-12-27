<script setup lang="ts">
import { ref } from 'vue';
import StepperDescription from '../../components/StepperDescription.vue';
import StepperIndicator from '../../components/StepperIndicator.vue';
import StepperItem from '../../components/StepperItem.vue';
import StepperRoot from '../../components/StepperRoot.vue';
import StepperSeparator from '../../components/StepperSeparator.vue';
import StepperTitle from '../../components/StepperTitle.vue';
import StepperTrigger from '../../components/StepperTrigger.vue';

const { defaultValue = 1, linear = true, disabled = false, orientation = 'horizontal', dir, disabledStep } = defineProps<{ defaultValue?: number; linear?: boolean; disabled?: boolean; orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl'; disabledStep?: number }>();
const steps = ['Cart', 'Address', 'Payment', 'Review'];
const model = ref(defaultValue);
</script>

<template>
  <StepperRoot v-slot="{ goToNextStep, goToPrevStep, isNextDisabled, isPrevDisabled }" v-model="model" aria-label="Checkout" :default-value="defaultValue" :linear="linear" :disabled="disabled" :orientation="orientation" :dir="dir">
    <StepperItem v-for="(name, i) in steps" :key="name" :step="i + 1" :disabled="disabledStep === i + 1">
      <StepperTrigger>
        <StepperIndicator />
      </StepperTrigger>
      <StepperTitle>{{ name }}</StepperTitle>
      <StepperDescription>About {{ name }}</StepperDescription>
      <StepperSeparator v-if="i < steps.length - 1" />
    </StepperItem>
    <button type="button" data-prev :disabled="isPrevDisabled" @click="goToPrevStep">
      Back
    </button>
    <button type="button" data-next :disabled="isNextDisabled" @click="goToNextStep">
      Next
    </button>
  </StepperRoot>
  <output data-step>{{ model }}</output>
</template>

<script setup lang="ts">
import { useStepper } from '../../composables/useStepper';
import Step from './parts/Step.vue';

const { defaultValue = 1, linear = true, disabled = false, orientation = 'horizontal', dir, disabledStep } = defineProps<{ defaultValue?: number; linear?: boolean; disabled?: boolean; orientation?: 'horizontal' | 'vertical'; dir?: 'ltr' | 'rtl'; disabledStep?: number }>();
const steps = ['Cart', 'Address', 'Payment', 'Review'];

const stepper = useStepper({ defaultValue, linear, disabled: () => disabled, orientation, dir });
const { root, status } = stepper.parts;
const { value: model, announcement, isNextDisabled, isPrevDisabled } = stepper;
</script>

<template>
  <div v-bind="root" :ref="root.ref" aria-label="Checkout">
    <Step v-for="(name, i) in steps" :key="name" :stepper="stepper" :step="i + 1" :name="name" :disabled="disabledStep === i + 1" :last="i === steps.length - 1" />
    <button type="button" data-prev :disabled="isPrevDisabled" @click="stepper.goToPrevStep()">
      Back
    </button>
    <button type="button" data-next :disabled="isNextDisabled" @click="stepper.goToNextStep()">
      Next
    </button>
    <span v-bind="status">{{ announcement }}</span>
  </div>
  <output data-step>{{ model }}</output>
</template>

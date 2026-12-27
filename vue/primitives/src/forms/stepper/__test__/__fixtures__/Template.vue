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
  <StepperRoot v-slot="{ props: root, goToNextStep, goToPrevStep, isNextDisabled, isPrevDisabled }" v-model="model" :default-value="defaultValue" :linear="linear" :disabled="disabled" :orientation="orientation" :dir="dir" as="template">
    <section v-bind="root" :ref="root.ref" class="mine" aria-label="Checkout">
      <StepperItem v-for="(name, i) in steps" :key="name" v-slot="{ props: item }" :step="i + 1" :disabled="disabledStep === i + 1" as="template">
        <div v-bind="item">
          <StepperTrigger v-slot="{ props: trigger }" as="template">
            <button v-bind="trigger" :ref="trigger.ref">
              <StepperIndicator v-slot="{ props: indicator, step }" as="template">
                <span v-bind="indicator">{{ step }}</span>
              </StepperIndicator>
            </button>
          </StepperTrigger>
          <StepperTitle v-slot="{ props: title }" as="template">
            <h4 v-bind="title" :ref="title.ref">
              {{ name }}
            </h4>
          </StepperTitle>
          <StepperDescription v-slot="{ props: description }" as="template">
            <p v-bind="description" :ref="description.ref">
              About {{ name }}
            </p>
          </StepperDescription>
          <StepperSeparator v-if="i < steps.length - 1" v-slot="{ props: separator }" as="template">
            <hr v-bind="separator">
          </StepperSeparator>
        </div>
      </StepperItem>
      <button type="button" data-prev :disabled="isPrevDisabled" @click="goToPrevStep">
        Back
      </button>
      <button type="button" data-next :disabled="isNextDisabled" @click="goToNextStep">
        Next
      </button>
    </section>
  </StepperRoot>
  <output data-step>{{ model }}</output>
</template>

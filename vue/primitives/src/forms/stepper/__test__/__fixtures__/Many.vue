<script setup lang="ts">
import { ref } from 'vue';
import StepperIndicator from '../../components/StepperIndicator.vue';
import StepperItem from '../../components/StepperItem.vue';
import StepperRoot from '../../components/StepperRoot.vue';
import StepperTitle from '../../components/StepperTitle.vue';
import StepperTrigger from '../../components/StepperTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const step = ref(1);
</script>

<template>
  <button data-flip type="button" @click="step = step % 3 + 1">
    Next
  </button>
  <StepperRoot v-for="i in n" :key="i" :model-value="step" :aria-label="`Steps ${i}`" :linear="false">
    <StepperItem v-for="s in 3" :key="s" :step="s">
      <StepperTrigger>
        <StepperIndicator />
      </StepperTrigger>
      <StepperTitle>Step {{ s }}</StepperTitle>
    </StepperItem>
  </StepperRoot>
</template>

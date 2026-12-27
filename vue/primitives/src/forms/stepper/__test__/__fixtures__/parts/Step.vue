<script setup lang="ts">
import type { StepperMembership } from '../../../composables/useStepperItem';
import { useStepperItem } from '../../../composables/useStepperItem';

const props = defineProps<{ stepper: StepperMembership; step: number; name: string; disabled: boolean; last: boolean }>();

const { parts: { item, trigger, indicator, title, description, separator } } = useStepperItem({
  stepper: props.stepper,
  step: () => props.step,
  disabled: () => props.disabled,
});
</script>

<template>
  <div v-bind="item">
    <button v-bind="trigger" :ref="trigger.ref">
      <span v-bind="indicator">{{ step }}</span>
    </button>
    <h4 v-bind="title" :ref="title.ref">
      {{ name }}
    </h4>
    <p v-bind="description" :ref="description.ref">
      About {{ name }}
    </p>
    <div v-if="!last" v-bind="separator" />
  </div>
</template>

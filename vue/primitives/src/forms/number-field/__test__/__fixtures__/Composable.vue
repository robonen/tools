<script setup lang="ts">
import { useNumberField } from '../../composables/useNumberField';
import { useNumberFieldStepper } from '../../composables/useNumberFieldStepper';

const { defaultValue = 2, min = 0, max = 10, step = 1, disabled = false, readonly = false, required = false, name, currency = false } = defineProps<{ defaultValue?: number | null; min?: number; max?: number; step?: number; disabled?: boolean; readonly?: boolean; required?: boolean; name?: string; currency?: boolean }>();
const formatOptions = currency ? { style: 'currency', currency: 'USD' } as const : undefined;

const field = useNumberField({
  defaultValue,
  min,
  max,
  step,
  disabled: () => disabled,
  readonly: () => readonly,
  required: () => required,
  name: () => name,
  formatOptions,
  locale: 'en-US',
});
const { parts: { button: minus } } = useNumberFieldStepper({ field, direction: -1 });
const { parts: { button: plus } } = useNumberFieldStepper({ field, direction: 1 });
const { root, input, hiddenInput } = field.parts;
const { hasInput } = field;
</script>

<template>
  <form aria-label="Order" @submit.prevent>
    <div v-bind="root" :ref="root.ref">
      <button v-bind="minus">
        -
      </button>
      <input v-bind="input" :ref="input.ref" aria-label="Quantity">
      <button v-bind="plus">
        +
      </button>
      <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import NumberFieldDecrement from '../../components/NumberFieldDecrement.vue';
import NumberFieldIncrement from '../../components/NumberFieldIncrement.vue';
import NumberFieldInput from '../../components/NumberFieldInput.vue';
import NumberFieldRoot from '../../components/NumberFieldRoot.vue';

const { defaultValue = 2, min = 0, max = 10, step = 1, disabled = false, readonly = false, required = false, name, currency = false } = defineProps<{ defaultValue?: number | null; min?: number; max?: number; step?: number; disabled?: boolean; readonly?: boolean; required?: boolean; name?: string; currency?: boolean }>();
const formatOptions = currency ? { style: 'currency', currency: 'USD' } as const : undefined;
const model = ref<number | null>(defaultValue);
</script>

<template>
  <form aria-label="Order" @submit.prevent>
    <NumberFieldRoot v-slot="{ props: root }" v-model="model" :default-value="defaultValue" :min="min" :max="max" :step="step" :disabled="disabled" :readonly="readonly" :required="required" :name="name" :format-options="formatOptions" locale="en-US" as="template">
      <div v-bind="root" :ref="root.ref" class="mine">
        <NumberFieldDecrement v-slot="{ props }" as="template">
          <button v-bind="props">
            -
          </button>
        </NumberFieldDecrement>
        <NumberFieldInput v-slot="{ props }" as="template">
          <input v-bind="props" :ref="props.ref" aria-label="Quantity">
        </NumberFieldInput>
        <NumberFieldIncrement v-slot="{ props }" as="template">
          <button v-bind="props">
            +
          </button>
        </NumberFieldIncrement>
      </div>
    </NumberFieldRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ model }}</output>
</template>

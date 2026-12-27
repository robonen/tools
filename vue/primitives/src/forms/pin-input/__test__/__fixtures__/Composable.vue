<script setup lang="ts">
import { ref } from 'vue';
import { usePinInput } from '../../composables/usePinInput';
import Cell from './parts/Cell.vue';

const { defaultValue = [], length = 4, type = 'text', mask = false, otp = false, disabled = false, required = false, name, placeholder = '○', dir, cellDisabled } = defineProps<{ defaultValue?: string[]; length?: number; type?: 'text' | 'number'; mask?: boolean; otp?: boolean; disabled?: boolean; required?: boolean; name?: string; placeholder?: string; dir?: 'ltr' | 'rtl'; cellDisabled?: number }>();
const done = ref('');

const pin = usePinInput({
  defaultValue,
  length,
  type,
  mask,
  otp,
  disabled: () => disabled,
  required,
  name,
  placeholder,
  dir,
  onComplete: (code) => {
    done.value = code;
  },
});
const { root, hiddenInput } = pin.parts;
const { hasInput, code } = pin;
</script>

<template>
  <form aria-label="Verify" @submit.prevent>
    <div v-bind="root" :ref="root.ref" aria-label="Code">
      <Cell v-for="i in length" :key="i" :pin="pin" :index="i - 1" :disabled="cellDisabled === i - 1" />
      <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
  <output data-code>{{ code }}</output>
  <output data-done>{{ done }}</output>
</template>

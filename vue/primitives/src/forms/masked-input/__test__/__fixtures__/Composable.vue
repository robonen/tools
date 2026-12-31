<script setup lang="ts">
import type { MaskedInputValueMode } from '../../composables/useMaskedInput';
import { ref } from 'vue';
import { useMaskedInput } from '../../index';

const props = withDefaults(defineProps<{
  mask?: string;
  valueMode?: MaskedInputValueMode;
  defaultValue?: string;
  disabled?: boolean;
  readonly?: boolean;
  clearOnEscape?: boolean;
  name?: string;
}>(), {
  mask: '(###) ###-####',
  valueMode: 'masked',
  defaultValue: '5551234',
  disabled: false,
  readonly: false,
  clearOnEscape: true,
  name: undefined,
});

const value = ref(props.defaultValue);

const api = useMaskedInput({
  mask: () => props.mask,
  valueMode: () => props.valueMode,
  modelValue: value,
  defaultValue: props.defaultValue,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  clearOnEscape: () => props.clearOnEscape,
  name: () => props.name,
  onChange: (next) => {
    value.value = next;
  },
});

const { root, input, clear, formInput } = api.parts;
const { hasInput } = api;
</script>

<template>
  <form>
    <div v-bind="root" :ref="root.ref">
      <input v-bind="input" :ref="input.ref" aria-label="Phone number">
      <button v-bind="clear" :ref="clear.ref" aria-label="Clear phone number">
        Clear
      </button>
      <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
    </div>
    <output>{{ value }}</output>
  </form>
</template>

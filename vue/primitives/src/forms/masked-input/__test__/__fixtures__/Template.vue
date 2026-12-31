<script setup lang="ts">
import type { MaskedInputValueMode } from '../../composables/useMaskedInput';
import { ref } from 'vue';
import { MaskedInputClear, MaskedInputInput, MaskedInputRoot } from '../../index';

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
</script>

<template>
  <form>
    <MaskedInputRoot
      v-model="value"
      as="template"
      :mask="props.mask"
      :value-mode="props.valueMode"
      :default-value="props.defaultValue"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :clear-on-escape="props.clearOnEscape"
      :name="props.name"
      v-slot="{ props: rootProps }"
    >
      <div v-bind="rootProps" :ref="rootProps.ref">
        <MaskedInputInput as="template" v-slot="{ props: inputProps }">
          <input v-bind="inputProps" :ref="inputProps.ref" aria-label="Phone number">
        </MaskedInputInput>
        <MaskedInputClear as="template" v-slot="{ props: clearProps }">
          <button v-bind="clearProps" :ref="clearProps.ref" aria-label="Clear phone number">
            Clear
          </button>
        </MaskedInputClear>
      </div>
    </MaskedInputRoot>
    <output>{{ value }}</output>
  </form>
</template>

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
      :mask="props.mask"
      :value-mode="props.valueMode"
      :default-value="props.defaultValue"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :clear-on-escape="props.clearOnEscape"
      :name="props.name"
    >
      <MaskedInputInput aria-label="Phone number" />
      <MaskedInputClear aria-label="Clear phone number">
        Clear
      </MaskedInputClear>
    </MaskedInputRoot>
    <output>{{ value }}</output>
  </form>
</template>

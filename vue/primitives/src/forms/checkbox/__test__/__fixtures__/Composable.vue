<script setup lang="ts">
import { useCheckbox } from '../../composables/useCheckbox';

const { defaultChecked = false, disabled = false, required = false, name, label = 'Accept terms' } = defineProps<{ defaultChecked?: boolean | 'indeterminate'; disabled?: boolean; required?: boolean; name?: string; label?: string }>();

const { state, parts: { root, indicator, input }, hasInput } = useCheckbox({
  defaultValue: defaultChecked,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
});
</script>

<template>
  <form aria-label="Terms">
    <button v-bind="root" :ref="root.ref" :aria-label="label">
      <span v-if="state !== false" v-bind="indicator">{{ state === 'indeterminate' ? '–' : '✓' }}</span>
    </button>
    <input v-if="hasInput()" v-bind="input" :ref="input.ref">
    <button type="reset">
      Reset
    </button>
  </form>
</template>

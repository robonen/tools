<script setup lang="ts">
import { useRadio } from '../../composables/useRadio';

const { defaultChecked = false, disabled = false, required = false, name } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; required?: boolean; name?: string }>();

const { checked, parts: { root, indicator, input }, hasInput } = useRadio({
  defaultValue: defaultChecked,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
  value: 'yes',
});
</script>

<template>
  <form aria-label="Terms">
    <button v-bind="root" :ref="root.ref" aria-label="Accept">
      <span v-if="checked" v-bind="indicator" class="dot" />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </button>
    <button type="reset">
      Reset
    </button>
  </form>
</template>

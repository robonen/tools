<script setup lang="ts">
import { useSwitch } from '../../composables/useSwitch';

const { defaultChecked = false, disabled = false, required = false, name, label = 'Wi-Fi' } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; required?: boolean; name?: string; label?: string }>();

const { parts: { root, thumb, input }, hasInput } = useSwitch({
  defaultValue: defaultChecked,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
});
</script>

<template>
  <form aria-label="Settings">
    <button v-bind="root" :ref="root.ref" :aria-label="label">
      <span v-bind="thumb" />
    </button>
    <input v-if="hasInput()" v-bind="input" :ref="input.ref">
    <button type="reset">
      Reset
    </button>
  </form>
</template>

<script setup lang="ts">
import { useToggle } from '../../composables/useToggle';

const { defaultPressed = false, disabled = false, required = false, name, label = 'Bold' } = defineProps<{ defaultPressed?: boolean; disabled?: boolean; required?: boolean; name?: string; label?: string }>();

const { parts: { root, input }, hasInput } = useToggle({
  defaultValue: defaultPressed,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
});
</script>

<template>
  <form aria-label="Editor">
    <button v-bind="root" :ref="root.ref" :aria-label="label">
      B
    </button>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
    <button type="reset">
      Reset
    </button>
  </form>
</template>

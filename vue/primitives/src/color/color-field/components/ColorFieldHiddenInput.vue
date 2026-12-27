<script lang="ts">
/**
 * Hidden native `<input>` serializing `ColorFieldRoot`'s canonical color as
 * `#rrggbbaa` for `<form>` submission, constraint validation, and `form.reset()`.
 */
export interface ColorFieldHiddenInputProps {
  /** Form field `name` (renders nothing when omitted). */
  name?: string;
  /** Target `<form>` id attribute. */
  form?: string;
  /** Mark the hidden input as required for native validation. */
  required?: boolean;
}
</script>

<script setup lang="ts">
import { injectColorFieldContext } from '../composables/context';
import { useColorFieldHiddenInput } from '../composables/useColorField';

const props = withDefaults(defineProps<ColorFieldHiddenInputProps>(), {
  name: undefined,
  form: undefined,
  required: undefined,
});

const field = injectColorFieldContext();
const { hasInput, parts: { input } } = useColorFieldHiddenInput({
  field,
  name: () => props.name,
  form: () => props.form,
  required: () => props.required,
});
</script>

<template>
  <input v-if="hasInput" v-bind="input" :ref="input.ref">
</template>

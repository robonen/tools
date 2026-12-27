<script setup lang="ts">
import { ref } from 'vue';
import { useEditable } from '../../composables/useEditable';

const { defaultValue = 'Ada', activationMode = 'focus', submitMode = 'blur', disabled = false, readonly = false, required = false, name, selectOnFocus = false, autoResize = false, defaultEditing = false, maxLength } = defineProps<{ defaultValue?: string; activationMode?: 'focus' | 'dblclick' | 'none'; submitMode?: 'blur' | 'enter' | 'both' | 'none'; disabled?: boolean; readonly?: boolean; required?: boolean; name?: string; selectOnFocus?: boolean; autoResize?: boolean; defaultEditing?: boolean; maxLength?: number }>();
const submitted = ref<string[]>([]);

const editable = useEditable({
  id: 'name-input',
  defaultValue,
  activationMode,
  submitMode,
  disabled: () => disabled,
  readonly,
  required,
  name,
  selectOnFocus,
  autoResize,
  defaultEditing,
  maxLength,
  placeholder: 'Your name',
  onSubmit: value => submitted.value.push(value),
});
const { root, area, preview, input, editTrigger, submitTrigger, cancelTrigger, hiddenInput } = editable.parts;
const { hasInput, previewText, value: model } = editable;
</script>

<template>
  <form aria-label="Profile" @submit.prevent>
    <label for="name-input">Name</label>
    <div v-bind="root" :ref="root.ref">
      <div v-bind="area">
        <span v-bind="preview">{{ previewText }}</span>
        <input v-bind="input" :ref="input.ref">
      </div>
      <button v-bind="editTrigger">
        Edit
      </button>
      <button v-bind="submitTrigger">
        Save
      </button>
      <button v-bind="cancelTrigger">
        Cancel
      </button>
      <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
  <output data-value>{{ model }}</output>
  <output data-submitted>{{ submitted.join(",") }}</output>
  <button type="button" data-outside>
    Outside
  </button>
</template>

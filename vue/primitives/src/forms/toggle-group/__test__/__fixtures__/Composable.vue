<script setup lang="ts">
import { useToggleGroup } from '../../composables/useToggleGroup';
import Item from './parts/Item.vue';

const { multiple = false, defaultValue, disabled = false, required = false, name, lockItalic = false, roving = true } = defineProps<{ multiple?: boolean; defaultValue?: string | string[]; disabled?: boolean; required?: boolean; name?: string; lockItalic?: boolean; roving?: boolean }>();
const marks = ['bold', 'italic', 'underline'];

const group = useToggleGroup<string>({
  defaultValue: defaultValue ?? (multiple ? ['bold'] : 'bold'),
  multiple,
  disabled: () => disabled,
  required: () => required,
  name: () => name,
  rovingFocus: () => roving,
});
const { root } = group.parts;
</script>

<template>
  <form aria-label="Editor">
    <div v-bind="root" :ref="root.ref" aria-label="Formatting">
      <Item v-for="mark in marks" :key="mark" :group="group" :value="mark" :disabled="lockItalic && mark === 'italic'" />
    </div>
    <button type="reset">
      Reset
    </button>
  </form>
</template>

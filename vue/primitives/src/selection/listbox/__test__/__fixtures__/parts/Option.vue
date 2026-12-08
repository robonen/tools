<script setup lang="ts">
import type { UseListboxReturn } from '../../../composables/useListbox';
import { useListboxOption } from '../../../composables/useListboxOption';

const { listbox, value, disabled = false } = defineProps<{ listbox: UseListboxReturn<string>; value: string; disabled?: boolean }>();

const { selected, parts: { option } } = useListboxOption({ listbox, value: () => value, disabled: () => disabled });
</script>

<template>
  <div v-bind="option" :ref="option.ref">
    <slot />
    <span v-if="selected" aria-hidden="true">✓</span>
  </div>
</template>

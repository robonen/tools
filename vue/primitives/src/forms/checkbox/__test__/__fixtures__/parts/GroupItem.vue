<script setup lang="ts">
import type { UseCheckboxGroupReturn } from '../../../composables/useCheckboxGroup';
import { useCheckbox } from '../../../composables/useCheckbox';

const { group, value, label, parent = false, disabled = false } = defineProps<{ group: UseCheckboxGroupReturn<string>; value?: string; label: string; parent?: boolean; disabled?: boolean }>();

const { state, parts: { root, indicator, input }, hasInput } = useCheckbox({
  group,
  value: () => value,
  parent: () => parent,
  disabled: () => disabled,
});
</script>

<template>
  <button v-bind="root" :ref="root.ref" :aria-label="label">
    <span v-if="state !== false" v-bind="indicator">{{ state === 'indeterminate' ? '–' : '✓' }}</span>
  </button>
  <input v-if="hasInput()" v-bind="input" :ref="input.ref">
</template>

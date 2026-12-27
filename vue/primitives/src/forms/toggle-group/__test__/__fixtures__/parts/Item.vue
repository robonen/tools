<script setup lang="ts">
import type { UseToggleGroupReturn } from '../../../composables/useToggleGroup';
import { useToggle } from '../../../../toggle/composables/useToggle';

const { group, value, disabled = false } = defineProps<{ group: UseToggleGroupReturn<string>; value: string; disabled?: boolean }>();

const { parts: { root, input }, hasInput } = useToggle({
  group,
  value: () => value,
  disabled: () => disabled,
});
</script>

<template>
  <button v-bind="root" :ref="root.ref" :aria-label="value">
    {{ value[0] }}
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
</template>

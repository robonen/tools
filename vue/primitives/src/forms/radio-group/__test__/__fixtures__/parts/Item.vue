<script setup lang="ts">
import type { UseRadioGroupReturn } from '../../../composables/useRadioGroup';
import { useRadio } from '../../../composables/useRadio';

const { group, value, disabled = false } = defineProps<{ group: UseRadioGroupReturn<string>; value: string; disabled?: boolean }>();

const { checked, parts: { root, indicator, input }, hasInput } = useRadio({
  group,
  value: () => value,
  disabled: () => disabled,
});
</script>

<template>
  <button v-bind="root" :ref="root.ref" :aria-label="value">
    <span v-if="checked" v-bind="indicator" class="dot" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
</template>

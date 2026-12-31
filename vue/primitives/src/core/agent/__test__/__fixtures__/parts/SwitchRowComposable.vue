<script setup lang="ts">
import { useSwitch } from '../../../../../forms/switch/composables/useSwitch';

const props = defineProps<{
  id: string;
  label: string;
  checked: boolean;
}>();

const emit = defineEmits<{
  'update:checked': [value: boolean];
}>();

const { parts: { root, thumb } } = useSwitch({
  id: () => props.id,
  modelValue: () => props.checked,
  onChange: value => emit('update:checked', value),
});
</script>

<template>
  <div>
    <label :for="props.id">{{ props.label }}</label>
    <button v-bind="root" :ref="root.ref">
      <span v-bind="thumb" />
    </button>
  </div>
</template>

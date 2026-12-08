<script setup lang="ts">
import { useSampleSwitch } from '../composables/useSampleSwitch';

const { defaultChecked = false, disabled = false, label = 'Wi-Fi' } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; label?: string }>();
const { parts: { root, thumb } } = useSampleSwitch({ defaultChecked, disabled: () => disabled });
</script>

<template>
  <button v-bind="root" :ref="root.ref" :aria-label="label">
    <span v-bind="thumb" />
  </button>
</template>

<script setup lang="ts">
import type { PinInputMembership } from '../../../composables/usePinInputCell';
import { usePinInputCell } from '../../../composables/usePinInputCell';

const props = defineProps<{ pin: PinInputMembership; index: number; disabled?: boolean }>();

const { parts: { input } } = usePinInputCell({ pin: props.pin, index: () => props.index, disabled: () => props.disabled });
</script>

<template>
  <input v-bind="input" :ref="input.ref">
</template>

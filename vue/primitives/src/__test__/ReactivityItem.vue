<script setup lang="ts">
import type { PartBindings } from '../core/parts/types';
import { onRenderTriggered } from 'vue';

const props = defineProps<{
  bindings: PartBindings;
  label: string;
  onTrigger: () => void;
}>();

onRenderTriggered(() => {
  props.onTrigger();
});
</script>

<template>
  <button v-bind="props.bindings">
    {{ props.label }}
  </button>
</template>

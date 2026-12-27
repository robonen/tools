<script setup lang="ts">
import type { UseGradientEditorReturn } from '../../../index';
import { useGradientEditorStop } from '../../../index';

const props = defineProps<{
  editor: UseGradientEditorReturn;
  stopId: string;
}>();

const api = useGradientEditorStop({
  editor: props.editor,
  stopId: () => props.stopId,
});

const { parts: { stop } } = api;
</script>

<template>
  <span
    v-bind="stop"
    :ref="stop.ref"
    style="position: absolute; top: 0; width: 14px; height: 24px;"
  />
</template>

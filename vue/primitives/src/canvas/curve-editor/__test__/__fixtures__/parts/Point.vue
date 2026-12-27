<script setup lang="ts">
import type { CurveEditorAnchor, UseCurveEditorReturn } from '../../../index';
import { useCurveEditorPoint } from '../../../index';

const props = defineProps<{
  editor: UseCurveEditorReturn;
  anchor: CurveEditorAnchor;
}>();

const api = useCurveEditorPoint({
  editor: props.editor,
  anchor: () => props.anchor,
});

const { parts: { point } } = api;
</script>

<template>
  <div
    v-bind="point"
    :ref="point.ref"
    style="position: absolute; width: 14px; height: 14px;"
  />
</template>

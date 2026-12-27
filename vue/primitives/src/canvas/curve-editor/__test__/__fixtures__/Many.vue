<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  CurveEditorCurve,
  CurveEditorPoint,
  CurveEditorRoot,
} from '../../index';

const midY = shallowRef(0.35);
function flip() {
  midY.value = midY.value === 0.35 ? 0.65 : 0.35;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <CurveEditorRoot
      v-for="i in 16"
      :key="i"
      v-slot="{ anchors }"
      :model-value="[
        { id: 'a', x: 0, y: 0 },
        { id: 'b', x: 0.5, y: midY },
        { id: 'c', x: 1, y: 1 },
      ]"
      :samples="64"
      style="position: relative; width: 120px; height: 100px;"
    >
      <svg width="120" height="100">
        <CurveEditorCurve />
      </svg>
      <CurveEditorPoint
        v-for="a in anchors"
        :key="a.id"
        :anchor="a"
        style="position: absolute; width: 8px; height: 8px;"
      />
    </CurveEditorRoot>
  </div>
</template>

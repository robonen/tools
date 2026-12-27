<script setup lang="ts">
import type {
  CurveEditorAnchor,
  CurveEditorChannel,
  CurveEditorDirection,
  CurveEditorInterpolation,
} from '../../index';
import { shallowRef } from 'vue';
import {
  CurveEditorCurve,
  CurveEditorGrid,
  CurveEditorPoint,
  CurveEditorRoot,
} from '../../index';

withDefaults(defineProps<{
  defaultValue?: CurveEditorAnchor[];
  interpolation?: CurveEditorInterpolation;
  monotonicX?: boolean;
  fixedEndpoints?: boolean;
  channel?: CurveEditorChannel;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  dir?: CurveEditorDirection;
}>(), {
  defaultValue: () => [
    { id: 'p0', x: 0, y: 0 },
    { id: 'p1', x: 0.5, y: 0.4 },
    { id: 'p2', x: 1, y: 1 },
  ],
  interpolation: 'monotone',
  monotonicX: true,
  fixedEndpoints: true,
  channel: 'value',
  step: 0.1,
  largeStep: 0.2,
  disabled: false,
  dir: 'ltr',
});

const committed = shallowRef('');
function onCommit(list: CurveEditorAnchor[]) {
  committed.value = list.map(a => `${a.x.toFixed(2)}:${a.y.toFixed(2)}`).join('|');
}
</script>

<template>
  <CurveEditorRoot
    v-slot="{ anchors }"
    aria-label="Tone curve"
    :default-value="defaultValue"
    :interpolation="interpolation"
    :monotonic-x="monotonicX"
    :fixed-endpoints="fixedEndpoints"
    :channel="channel"
    :step="step"
    :large-step="largeStep"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; width: 240px; height: 200px;"
    @anchors-commit="onCommit"
  >
    <svg width="240" height="200" style="display: block;">
      <CurveEditorGrid />
      <CurveEditorCurve />
    </svg>
    <CurveEditorPoint
      v-for="a in anchors"
      :key="a.id"
      :anchor="a"
      style="position: absolute; width: 14px; height: 14px;"
    />
    <span data-committed style="display: none;">{{ committed }}</span>
  </CurveEditorRoot>
</template>

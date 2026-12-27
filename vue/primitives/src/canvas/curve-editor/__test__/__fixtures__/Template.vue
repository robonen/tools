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
    v-slot="{ props: rootProps, anchors }"
    as="template"
    :default-value="defaultValue"
    :interpolation="interpolation"
    :monotonic-x="monotonicX"
    :fixed-endpoints="fixedEndpoints"
    :channel="channel"
    :step="step"
    :large-step="largeStep"
    :disabled="disabled"
    :dir="dir"
    @anchors-commit="onCommit"
  >
    <div
      class="mine-curve-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Tone curve"
      style="position: relative; width: 240px; height: 200px;"
    >
      <svg width="240" height="200" style="display: block;">
        <CurveEditorGrid v-slot="{ props: gridProps }" as="template">
          <g class="mine-curve-grid" v-bind="gridProps" :ref="gridProps.ref" />
        </CurveEditorGrid>
        <CurveEditorCurve v-slot="{ props: curveProps, d }" as="template">
          <path class="mine-curve-path" v-bind="curveProps" :ref="curveProps.ref" :d="d" fill="none" />
        </CurveEditorCurve>
      </svg>
      <CurveEditorPoint
        v-for="a in anchors"
        :key="a.id"
        v-slot="{ props: ptProps }"
        as="template"
        :anchor="a"
      >
        <div
          class="mine-curve-point"
          v-bind="ptProps"
          :ref="ptProps.ref"
          style="position: absolute; width: 14px; height: 14px;"
        />
      </CurveEditorPoint>
      <span data-committed style="display: none;">{{ committed }}</span>
    </div>
  </CurveEditorRoot>
</template>

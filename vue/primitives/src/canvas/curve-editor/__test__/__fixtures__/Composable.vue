<script setup lang="ts">
import type {
  CurveEditorAnchor,
  CurveEditorChannel,
  CurveEditorDirection,
  CurveEditorInterpolation,
} from '../../index';
import { shallowRef } from 'vue';
import {
  useCurveEditor,
  useCurveEditorCurve,
  useCurveEditorGrid,
} from '../../index';
import Point from './parts/Point.vue';

const props = withDefaults(defineProps<{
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

const editor = useCurveEditor({
  defaultValue: () => props.defaultValue,
  interpolation: () => props.interpolation,
  monotonicX: () => props.monotonicX,
  fixedEndpoints: () => props.fixedEndpoints,
  channel: () => props.channel,
  step: () => props.step,
  largeStep: () => props.largeStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
  onCommit: (list) => {
    committed.value = list.map(a => `${a.x.toFixed(2)}:${a.y.toFixed(2)}`).join('|');
  },
});

const gridApi = useCurveEditorGrid({ editor });
const curveApi = useCurveEditorCurve({ editor });

const { anchors, parts: { root } } = editor;
const { parts: { grid } } = gridApi;
const { parts: { curve } } = curveApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Tone curve"
    style="position: relative; width: 240px; height: 200px;"
  >
    <svg width="240" height="200" style="display: block;">
      <g v-bind="grid" :ref="grid.ref" />
      <path v-bind="curve" :ref="curve.ref" />
    </svg>
    <Point
      v-for="a in anchors"
      :key="a.id"
      :editor="editor"
      :anchor="a"
    />
    <span data-committed style="display: none;">{{ committed }}</span>
  </div>
</template>

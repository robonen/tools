<script setup lang="ts">
import type { GradientEditorDirection, GradientStop, GradientType } from '../../index';
import {
  useGradientEditor,
  useGradientEditorStops,
  useGradientEditorTrack,
} from '../../index';
import Stop from './parts/Stop.vue';

const props = withDefaults(defineProps<{
  defaultValue?: GradientStop[];
  type?: GradientType;
  defaultAngle?: number;
  defaultSelectedId?: string | null;
  minStops?: number;
  reorder?: boolean;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  dir?: GradientEditorDirection;
}>(), {
  defaultValue: () => [
    { id: 'a', position: 0.2, color: '#ff0000' },
    { id: 'b', position: 0.8, color: '#0000ff' },
  ],
  type: 'linear',
  defaultAngle: 90,
  defaultSelectedId: 'a',
  minStops: 2,
  reorder: true,
  step: 0.05,
  largeStep: 0.2,
  disabled: false,
  dir: 'ltr',
});

const editor = useGradientEditor({
  defaultValue: () => props.defaultValue,
  type: () => props.type,
  defaultAngle: () => props.defaultAngle,
  defaultSelectedId: () => props.defaultSelectedId,
  minStops: () => props.minStops,
  reorder: () => props.reorder,
  step: () => props.step,
  largeStep: () => props.largeStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
});

const trackApi = useGradientEditorTrack({ editor });
const stopsApi = useGradientEditorStops({ editor });

const { stops, cssGradient, parts: { root } } = editor;
const { parts: { track } } = trackApi;
const { parts: { stops: stopsPart } } = stopsApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Fill gradient"
    style="position: relative; width: 320px; padding: 8px;"
  >
    <div
      v-bind="track"
      :ref="track.ref"
      :style="{ position: 'relative', width: '300px', height: '24px', background: cssGradient }"
    >
      <div v-bind="stopsPart" :ref="stopsPart.ref" style="position: relative; width: 100%; height: 100%;">
        <Stop
          v-for="item in stops"
          :key="item.id"
          :editor="editor"
          :stop-id="item.id"
        />
      </div>
    </div>
    <span data-css style="display: none;">{{ cssGradient }}</span>
  </div>
</template>

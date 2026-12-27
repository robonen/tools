<script setup lang="ts">
import type { GradientEditorDirection, GradientStop, GradientType } from '../../index';
import {
  GradientEditorRoot,
  GradientEditorStop,
  GradientEditorStops,
  GradientEditorTrack,
} from '../../index';

withDefaults(defineProps<{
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
</script>

<template>
  <GradientEditorRoot
    v-slot="{ cssGradient }"
    aria-label="Fill gradient"
    :default-value="defaultValue"
    :type="type"
    :default-angle="defaultAngle"
    :default-selected-id="defaultSelectedId"
    :min-stops="minStops"
    :reorder="reorder"
    :step="step"
    :large-step="largeStep"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; width: 320px; padding: 8px;"
  >
    <GradientEditorTrack :style="{ position: 'relative', width: '300px', height: '24px', background: cssGradient }">
      <GradientEditorStops v-slot="{ stop }" style="position: relative; width: 100%; height: 100%;">
        <GradientEditorStop
          v-if="stop"
          :stop-id="stop.id"
          style="position: absolute; top: 0; width: 14px; height: 24px;"
        />
      </GradientEditorStops>
    </GradientEditorTrack>
    <span data-css style="display: none;">{{ cssGradient }}</span>
  </GradientEditorRoot>
</template>

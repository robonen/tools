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
    v-slot="{ props: rootProps, stops, cssGradient }"
    as="template"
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
  >
    <div
      class="mine-grad-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Fill gradient"
      style="position: relative; width: 320px; padding: 8px;"
    >
      <GradientEditorTrack v-slot="{ props: trackProps }" as="template">
        <div
          class="mine-grad-track"
          v-bind="trackProps"
          :ref="trackProps.ref"
          :style="{ position: 'relative', width: '300px', height: '24px', background: cssGradient }"
        >
          <GradientEditorStops v-slot="{ props: stopsProps }" as="template">
            <div
              class="mine-grad-stops"
              v-bind="stopsProps"
              :ref="stopsProps.ref"
              style="position: relative; width: 100%; height: 100%;"
            >
              <GradientEditorStop
                v-for="item in stops"
                :key="item.id"
                v-slot="{ props: stopProps }"
                as="template"
                :stop-id="item.id"
              >
                <span
                  class="mine-grad-stop"
                  v-bind="stopProps"
                  :ref="stopProps.ref"
                  style="position: absolute; top: 0; width: 14px; height: 24px;"
                />
              </GradientEditorStop>
            </div>
          </GradientEditorStops>
        </div>
      </GradientEditorTrack>
      <span data-css style="display: none;">{{ cssGradient }}</span>
    </div>
  </GradientEditorRoot>
</template>

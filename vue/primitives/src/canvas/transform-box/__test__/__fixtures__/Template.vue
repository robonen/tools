<script setup lang="ts">
import type { TransformBoxDirection, TransformBoxHandlePosition, TransformBoxValue } from '../../index';
import { shallowRef } from 'vue';
import {
  TransformBoxHandle,
  TransformBoxRoot,
  TransformBoxRotateHandle,
  TransformBoxStatus,
} from '../../index';

withDefaults(defineProps<{
  defaultValue?: TransformBoxValue;
  aspectRatio?: number | null;
  allowFlip?: boolean;
  rotationSnap?: number;
  rotationStep?: number;
  keyboardStep?: number;
  keyboardLargeStep?: number;
  minWidth?: number;
  minHeight?: number;
  disabled?: boolean;
  dir?: TransformBoxDirection;
}>(), {
  defaultValue: () => ({ x: 10, y: 20, width: 100, height: 80, rotation: 0 }),
  aspectRatio: null,
  allowFlip: true,
  rotationSnap: 15,
  rotationStep: 5,
  keyboardStep: 4,
  keyboardLargeStep: 20,
  minWidth: 5,
  minHeight: 5,
  disabled: false,
  dir: 'ltr',
});

const POSITIONS: TransformBoxHandlePosition[] = [
  'top',
  'right',
  'bottom',
  'left',
  'top-left',
  'top-right',
  'bottom-right',
  'bottom-left',
];

const committed = shallowRef('');
function onCommit(v: TransformBoxValue) {
  committed.value = `${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.width)},${Math.round(v.height)},${Math.round(v.rotation)}`;
}
</script>

<template>
  <div style="position: relative; width: 240px; height: 200px;">
    <TransformBoxRoot
      v-slot="{ props: rootProps }"
      as="template"
      aria-label="Layer transform"
      :default-value="defaultValue"
      :aspect-ratio="aspectRatio"
      :allow-flip="allowFlip"
      :rotation-snap="rotationSnap"
      :rotation-step="rotationStep"
      :keyboard-step="keyboardStep"
      :keyboard-large-step="keyboardLargeStep"
      :min-width="minWidth"
      :min-height="minHeight"
      :disabled="disabled"
      :dir="dir"
      @transform-commit="onCommit"
    >
      <div
        class="mine-box"
        v-bind="rootProps"
        :ref="rootProps.ref"
        aria-label="Layer transform"
      >
        <TransformBoxHandle
          v-for="pos in POSITIONS"
          :key="pos"
          v-slot="{ props: handleProps }"
          as="template"
          :position="pos"
        >
          <button
            type="button"
            class="mine-handle"
            v-bind="handleProps"
            :ref="handleProps.ref"
            style="width: 12px; height: 12px;"
          />
        </TransformBoxHandle>
        <TransformBoxRotateHandle v-slot="{ props: rotProps }" as="template">
          <button
            type="button"
            class="mine-rotate"
            v-bind="rotProps"
            :ref="rotProps.ref"
            style="width: 12px; height: 12px;"
          />
        </TransformBoxRotateHandle>
        <TransformBoxStatus v-slot="{ props: statusProps, message }" as="template">
          <span class="mine-status" v-bind="statusProps" :ref="statusProps.ref">{{ message }}</span>
        </TransformBoxStatus>
      </div>
    </TransformBoxRoot>
    <span data-committed style="display: none;">{{ committed }}</span>
  </div>
</template>

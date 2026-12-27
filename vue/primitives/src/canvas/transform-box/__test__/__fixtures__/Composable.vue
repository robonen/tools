<script setup lang="ts">
import type { TransformBoxDirection, TransformBoxHandlePosition, TransformBoxValue } from '../../index';
import { shallowRef } from 'vue';
import {
  useTransformBox,
  useTransformBoxHandle,
  useTransformBoxRotateHandle,
  useTransformBoxStatus,
} from '../../index';

const props = withDefaults(defineProps<{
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

const box = useTransformBox({
  defaultValue: () => props.defaultValue,
  aspectRatio: () => props.aspectRatio,
  allowFlip: () => props.allowFlip,
  rotationSnap: () => props.rotationSnap,
  rotationStep: () => props.rotationStep,
  keyboardStep: () => props.keyboardStep,
  keyboardLargeStep: () => props.keyboardLargeStep,
  minWidth: () => props.minWidth,
  minHeight: () => props.minHeight,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
  onCommit: (v) => {
    committed.value = `${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.width)},${Math.round(v.height)},${Math.round(v.rotation)}`;
  },
});

const handles = POSITIONS.map(pos => ({
  pos,
  handle: useTransformBoxHandle({ box, position: pos }).parts.handle,
}));
const rotateApi = useTransformBoxRotateHandle({ box });
const statusApi = useTransformBoxStatus({ box });

const { parts: { root } } = box;
const { parts: { rotateHandle } } = rotateApi;
const { message, parts: { status } } = statusApi;
</script>

<template>
  <div style="position: relative; width: 240px; height: 200px;">
    <div
      v-bind="root"
      :ref="root.ref"
      aria-label="Layer transform"
    >
      <button
        v-for="entry in handles"
        :key="entry.pos"
        v-bind="entry.handle.value"
        :ref="entry.handle.value.ref"
        style="width: 12px; height: 12px;"
      />
      <button
        v-bind="rotateHandle"
        :ref="rotateHandle.ref"
        style="width: 12px; height: 12px;"
      />
      <span v-bind="status" :ref="status.ref">{{ message }}</span>
    </div>
    <span data-committed style="display: none;">{{ committed }}</span>
  </div>
</template>

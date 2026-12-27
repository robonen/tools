<script setup lang="ts">
import type { CropDirection, CropRect, CropUnits } from '../../index';
import { shallowRef } from 'vue';
import {
  CROP_HANDLE_POSITIONS,
  CropArea,
  CropGrid,
  CropHandle,
  CropOverlay,
  CropRoot,
} from '../../index';

withDefaults(defineProps<{
  defaultValue?: CropRect | null;
  units?: CropUnits;
  aspectRatio?: number | null;
  mediaWidth?: number;
  mediaHeight?: number;
  grid?: boolean;
  createOnEmpty?: boolean;
  keyboardStep?: number;
  keyboardLargeStep?: number;
  disabled?: boolean;
  dir?: CropDirection;
}>(), {
  defaultValue: () => ({ x: 0.2, y: 0.2, width: 0.4, height: 0.4 }),
  units: 'normalized',
  aspectRatio: null,
  mediaWidth: 400,
  mediaHeight: 400,
  grid: true,
  createOnEmpty: true,
  keyboardStep: 0.05,
  keyboardLargeStep: 0.1,
  disabled: false,
  dir: 'ltr',
});

const committed = shallowRef('');
function onCommit(r: CropRect | null) {
  committed.value = r ? `${r.x.toFixed(2)},${r.y.toFixed(2)},${r.width.toFixed(2)},${r.height.toFixed(2)}` : 'null';
}
</script>

<template>
  <CropRoot
    :default-value="defaultValue"
    :units="units"
    :aspect-ratio="aspectRatio"
    :media-width="mediaWidth"
    :media-height="mediaHeight"
    :grid="grid"
    :create-on-empty="createOnEmpty"
    :keyboard-step="keyboardStep"
    :keyboard-large-step="keyboardLargeStep"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; width: 320px; height: 240px;"
    @crop-commit="onCommit"
  >
    <CropOverlay />
    <CropArea>
      <CropGrid />
      <CropHandle
        v-for="pos in CROP_HANDLE_POSITIONS"
        :key="pos"
        :position="pos"
        style="width: 12px; height: 12px;"
      />
    </CropArea>
    <span data-committed style="display: none;">{{ committed }}</span>
  </CropRoot>
</template>

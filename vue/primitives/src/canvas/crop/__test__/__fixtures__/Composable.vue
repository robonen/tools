<script setup lang="ts">
import type { CropDirection, CropRect, CropUnits } from '../../index';
import { shallowRef } from 'vue';
import {
  CROP_HANDLE_POSITIONS,
  useCrop,
  useCropArea,
  useCropGrid,
  useCropHandle,
  useCropOverlay,
} from '../../index';

const props = withDefaults(defineProps<{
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

const crop = useCrop({
  defaultValue: () => props.defaultValue,
  units: () => props.units,
  aspectRatio: () => props.aspectRatio,
  mediaWidth: () => props.mediaWidth,
  mediaHeight: () => props.mediaHeight,
  grid: () => props.grid,
  createOnEmpty: () => props.createOnEmpty,
  keyboardStep: () => props.keyboardStep,
  keyboardLargeStep: () => props.keyboardLargeStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  onCommit: (r) => {
    committed.value = r ? `${r.x.toFixed(2)},${r.y.toFixed(2)},${r.width.toFixed(2)},${r.height.toFixed(2)}` : 'null';
  },
});

const overlayApi = useCropOverlay({ crop });
const areaApi = useCropArea({ crop });
const gridApi = useCropGrid({ crop });
const handles = CROP_HANDLE_POSITIONS.map(pos => ({
  pos,
  handle: useCropHandle({ crop, position: pos }).parts.handle,
}));

const { parts: { root } } = crop;
const { visible: overlayVisible, rects, parts: { overlay } } = overlayApi;
const { visible: areaVisible, parts: { area } } = areaApi;
const { visible: gridVisible, lines, parts: { grid: gridPart } } = gridApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    style="position: relative; width: 320px; height: 240px;"
  >
    <div v-if="overlayVisible" v-bind="overlay" :ref="overlay.ref">
      <span
        v-for="r in rects"
        :key="r.key"
        :data-side="r.key"
        :style="r.style"
      />
    </div>
    <div v-if="areaVisible" v-bind="area" :ref="area.ref">
      <div v-if="gridVisible" v-bind="gridPart" :ref="gridPart.ref">
        <span
          v-for="(pct, i) in lines"
          :key="`v-${i}`"
          data-orientation="vertical"
          :style="{ position: 'absolute', top: '0', bottom: '0', left: `${pct}%`, width: '0' }"
        />
        <span
          v-for="(pct, i) in lines"
          :key="`h-${i}`"
          data-orientation="horizontal"
          :style="{ position: 'absolute', left: '0', right: '0', top: `${pct}%`, height: '0' }"
        />
      </div>
      <button
        v-for="entry in handles"
        :key="entry.pos"
        v-bind="entry.handle.value"
        :ref="entry.handle.value.ref"
        style="width: 12px; height: 12px;"
      />
    </div>
    <span data-committed style="display: none;">{{ committed }}</span>
  </div>
</template>

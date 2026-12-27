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
    v-slot="{ props: rootProps }"
    as="template"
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
    @crop-commit="onCommit"
  >
    <div
      class="mine-crop-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      style="position: relative; width: 320px; height: 240px;"
    >
      <CropOverlay v-slot="{ props: overlayProps, rects }" as="template">
        <div class="mine-crop-overlay" v-bind="overlayProps" :ref="overlayProps.ref">
          <span
            v-for="r in rects"
            :key="r.key"
            :data-side="r.key"
            :style="r.style"
          />
        </div>
      </CropOverlay>
      <CropArea v-slot="{ props: areaProps }" as="template">
        <div class="mine-crop-area" v-bind="areaProps" :ref="areaProps.ref">
          <CropGrid v-slot="{ props: gridProps, lines }" as="template">
            <div class="mine-crop-grid" v-bind="gridProps" :ref="gridProps.ref">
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
          </CropGrid>
          <CropHandle
            v-for="pos in CROP_HANDLE_POSITIONS"
            :key="pos"
            v-slot="{ props: handleProps }"
            as="template"
            :position="pos"
          >
            <button
              type="button"
              class="mine-crop-handle"
              v-bind="handleProps"
              :ref="handleProps.ref"
              style="width: 12px; height: 12px;"
            />
          </CropHandle>
        </div>
      </CropArea>
      <span data-committed style="display: none;">{{ committed }}</span>
    </div>
  </CropRoot>
</template>

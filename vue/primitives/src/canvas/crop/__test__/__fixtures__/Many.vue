<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  CROP_HANDLE_POSITIONS,
  CropArea,
  CropGrid,
  CropHandle,
  CropOverlay,
  CropRoot,
} from '../../index';

const offset = shallowRef(0.1);
function flip() {
  offset.value = offset.value === 0.1 ? 0.25 : 0.1;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <CropRoot
      v-for="i in 20"
      :key="i"
      :model-value="{ x: offset, y: offset, width: 0.5, height: 0.5 }"
      style="position: relative; width: 120px; height: 80px;"
    >
      <CropOverlay />
      <CropArea>
        <CropGrid />
        <CropHandle
          v-for="pos in CROP_HANDLE_POSITIONS"
          :key="pos"
          :position="pos"
          style="width: 8px; height: 8px;"
        />
      </CropArea>
    </CropRoot>
  </div>
</template>

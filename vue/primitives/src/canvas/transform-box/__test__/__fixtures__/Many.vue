<script setup lang="ts">
import type { TransformBoxHandlePosition } from '../../index';
import { shallowRef } from 'vue';
import {
  TransformBoxHandle,
  TransformBoxRoot,
  TransformBoxRotateHandle,
  TransformBoxStatus,
} from '../../index';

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

const deg = shallowRef(0);
function flip() {
  deg.value = deg.value === 0 ? 45 : 0;
}
</script>

<template>
  <div style="position: relative; width: 400px; height: 300px;">
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <TransformBoxRoot
      v-for="i in 20"
      :key="i"
      :model-value="{ x: i * 10, y: i * 5, width: 80, height: 60, rotation: deg }"
    >
      <TransformBoxHandle
        v-for="pos in POSITIONS"
        :key="pos"
        :position="pos"
        style="width: 8px; height: 8px;"
      />
      <TransformBoxRotateHandle style="width: 8px; height: 8px;" />
      <TransformBoxStatus />
    </TransformBoxRoot>
  </div>
</template>

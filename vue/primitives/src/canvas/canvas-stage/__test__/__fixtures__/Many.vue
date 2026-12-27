<script setup lang="ts">
import { shallowRef } from 'vue';
import { CanvasStageRoot } from '../../index';

const zoom = shallowRef(1);
function flip() {
  zoom.value = zoom.value === 1 ? 1.5 : 1;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <CanvasStageRoot
      v-for="i in 20"
      :key="i"
      :viewport="{ x: i, y: 0, zoom }"
      :content-width="200"
      :content-height="150"
      :fit-on-ready="false"
      style="position: relative; width: 120px; height: 80px;"
    >
      <div style="width: 200px; height: 150px;">
        Stage {{ i }}
      </div>
    </CanvasStageRoot>
  </div>
</template>

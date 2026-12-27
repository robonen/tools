<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  GradientEditorRoot,
  GradientEditorStops,
  GradientEditorTrack,
} from '../../index';

const pos = shallowRef(0.25);
function flip() {
  pos.value = pos.value === 0.25 ? 0.65 : 0.25;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <GradientEditorRoot
      v-for="i in 20"
      :key="i"
      :model-value="[
        { id: 'a', position: 0, color: '#ff0000' },
        { id: 'b', position: pos, color: '#00ff00' },
        { id: 'c', position: 1, color: '#0000ff' },
      ]"
      style="position: relative; width: 200px;"
    >
      <GradientEditorTrack style="position: relative; width: 200px; height: 20px;">
        <GradientEditorStops />
      </GradientEditorTrack>
    </GradientEditorRoot>
  </div>
</template>

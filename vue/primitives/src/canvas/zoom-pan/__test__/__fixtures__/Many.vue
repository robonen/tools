<script setup lang="ts">
import { shallowRef } from 'vue';
import { ViewportRoot } from '../../index';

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
    <ViewportRoot
      v-for="i in 24"
      :key="i"
      :viewport="{ x: i, y: i, zoom }"
      style="position: relative; width: 120px; height: 80px;"
    >
      <div style="width: 60px; height: 40px;">
        Item {{ i }}
      </div>
    </ViewportRoot>
  </div>
</template>

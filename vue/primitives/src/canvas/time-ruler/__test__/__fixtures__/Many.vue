<script setup lang="ts">
import { shallowRef } from 'vue';
import { TimeRulerCursor, TimeRulerRoot, TimeRulerTick } from '../../index';

const offset = shallowRef(0);
function flip() {
  offset.value = offset.value === 0 ? 5 : 0;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <TimeRulerRoot
      v-for="i in 20"
      :key="i"
      v-slot="{ ticks }"
      :duration="120"
      :offset="offset"
      :zoom="50"
      style="position: relative; width: 240px; height: 24px;"
    >
      <TimeRulerTick
        v-for="(t, idx) in ticks"
        :key="idx"
        :tick="t"
      />
      <TimeRulerCursor :time="2" />
    </TimeRulerRoot>
  </div>
</template>

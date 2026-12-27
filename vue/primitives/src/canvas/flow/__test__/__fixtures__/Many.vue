<script setup lang="ts">
import type { Viewport } from '../../index';
import { shallowRef } from 'vue';
import { FlowRoot } from '../../index';

const viewport = shallowRef<Viewport>({ x: 0, y: 0, zoom: 1 });

function panViewport() {
  const cur = viewport.value;
  viewport.value = {
    x: cur.x === 0 ? 40 : 0,
    y: cur.y === 0 ? -20 : 0,
    zoom: cur.zoom === 1 ? 1.25 : 1,
  };
}
</script>

<template>
  <div>
    <button type="button" data-flip="" @click="panViewport">
      Pan
    </button>
    <FlowRoot
      v-for="i in 8"
      :key="i"
      :viewport="viewport"
      :default-nodes="[
        { id: 'a', position: { x: 10, y: 10 }, data: { label: 'A' } },
        { id: 'b', position: { x: 120, y: 40 }, data: { label: 'B' } },
      ]"
      :default-edges="[{ id: 'e1', source: 'a', target: 'b', type: 'straight' }]"
      aria-label="Benchmark graph"
      :style="{ width: '220px', height: '100px' }"
    >
      <template #node-default="{ data }">
        <div>{{ (data as { label?: string } | undefined)?.label }}</div>
      </template>
    </FlowRoot>
  </div>
</template>

<script setup lang="ts">
import type { Viewport, ZoomPanAxis } from '../../index';
import { ViewportRoot } from '../../index';

withDefaults(defineProps<{
  defaultViewport?: Viewport;
  minZoom?: number;
  maxZoom?: number;
  axis?: ZoomPanAxis;
  disabled?: boolean;
  disableKeyboard?: boolean;
}>(), {
  defaultViewport: () => ({ x: 0, y: 0, zoom: 1 }),
  minZoom: 0.5,
  maxZoom: 4,
  axis: 'xy',
  disabled: false,
  disableKeyboard: false,
});
</script>

<template>
  <ViewportRoot
    v-slot="{ api }"
    aria-label="Photo viewport"
    :default-viewport="defaultViewport"
    :min-zoom="minZoom"
    :max-zoom="maxZoom"
    :axis="axis"
    :disabled="disabled"
    :disable-keyboard="disableKeyboard"
    style="position: relative; width: 320px; height: 240px;"
  >
    <div data-child style="width: 160px; height: 120px;">
      {{ Math.round(api.getViewport().zoom * 100) }}%
    </div>
  </ViewportRoot>
</template>

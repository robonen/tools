<script setup lang="ts">
import type { Viewport, ZoomPanAxis } from '../../index';
import { ViewportContent, ViewportRoot, ViewportSurface } from '../../index';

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
    v-slot="{ props: rootProps, api }"
    as="template"
    aria-label="Photo viewport"
    :default-viewport="defaultViewport"
    :min-zoom="minZoom"
    :max-zoom="maxZoom"
    :axis="axis"
    :disabled="disabled"
    :disable-keyboard="disableKeyboard"
  >
    <div
      class="mine-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Photo viewport"
      style="position: relative; width: 320px; height: 240px;"
    >
      <ViewportSurface v-slot="{ props: surfaceProps }" as="template">
        <div class="mine-surface" v-bind="surfaceProps" :ref="surfaceProps.ref">
          <ViewportContent v-slot="{ props: contentProps }" as="template">
            <div class="mine-content" v-bind="contentProps" :ref="contentProps.ref">
              <div data-child style="width: 160px; height: 120px;">
                {{ Math.round(api.getViewport().zoom * 100) }}%
              </div>
            </div>
          </ViewportContent>
        </div>
      </ViewportSurface>
    </div>
  </ViewportRoot>
</template>

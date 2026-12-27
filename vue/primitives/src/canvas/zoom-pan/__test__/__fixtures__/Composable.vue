<script setup lang="ts">
import type { Viewport, ZoomPanAxis } from '../../index';
import {
  useViewportContent,
  useViewportRoot,
  useViewportSurface,
} from '../../index';

const props = withDefaults(defineProps<{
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

const vpRoot = useViewportRoot({
  defaultViewport: () => props.defaultViewport,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  axis: () => props.axis,
  disabled: () => props.disabled,
  disableKeyboard: () => props.disableKeyboard,
  ariaLabel: 'Photo viewport',
});
const vpSurface = useViewportSurface({ context: vpRoot.context });
const vpContent = useViewportContent({ context: vpRoot.context });

const { viewport, parts: { root } } = vpRoot;
const { parts: { surface } } = vpSurface;
const { parts: { content } } = vpContent;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Photo viewport"
    style="position: relative; width: 320px; height: 240px;"
  >
    <div v-bind="surface" :ref="surface.ref">
      <div v-bind="content" :ref="content.ref">
        <div data-child style="width: 160px; height: 120px;">
          {{ Math.round(viewport.zoom * 100) }}%
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Viewport } from '../../../zoom-pan';
import {
  CanvasStageContent,
  CanvasStagePane,
  CanvasStageRoot,
  CanvasStageZoomIndicator,
} from '../../index';

withDefaults(defineProps<{
  defaultViewport?: Viewport;
  contentWidth?: number;
  contentHeight?: number;
  fitPadding?: number;
  fitOnReady?: boolean;
  panStep?: number;
  disabled?: boolean;
  disableKeyboardA11y?: boolean;
}>(), {
  defaultViewport: () => ({ x: 0, y: 0, zoom: 1 }),
  contentWidth: 320,
  contentHeight: 240,
  fitPadding: 0,
  fitOnReady: false,
  panStep: 40,
  disabled: false,
  disableKeyboardA11y: false,
});
</script>

<template>
  <CanvasStageRoot
    aria-label="Photo stage"
    :default-viewport="defaultViewport"
    :content-width="contentWidth"
    :content-height="contentHeight"
    :fit-padding="fitPadding"
    :fit-on-ready="fitOnReady"
    :pan-step="panStep"
    :disabled="disabled"
    :disable-keyboard-a11y="disableKeyboardA11y"
    style="position: relative; width: 320px; height: 240px;"
  >
    <template #surface>
      <CanvasStagePane>
        <CanvasStageContent>
          <div data-child style="width: 320px; height: 240px;">
            Canvas item
          </div>
        </CanvasStageContent>
      </CanvasStagePane>
      <CanvasStageZoomIndicator v-slot="{ percent }" :settle-delay="10">
        <span data-percent>{{ percent }}%</span>
      </CanvasStageZoomIndicator>
    </template>
  </CanvasStageRoot>
</template>

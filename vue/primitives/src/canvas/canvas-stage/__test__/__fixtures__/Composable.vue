<script setup lang="ts">
import type { Viewport } from '../../../zoom-pan';
import {
  useCanvasStage,
  useCanvasStageContent,
  useCanvasStagePane,
  useCanvasStageZoomIndicator,
} from '../../index';

const props = withDefaults(defineProps<{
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

const stage = useCanvasStage({
  defaultViewport: () => props.defaultViewport,
  contentWidth: () => props.contentWidth,
  contentHeight: () => props.contentHeight,
  fitPadding: () => props.fitPadding,
  fitOnReady: () => props.fitOnReady,
  panStep: () => props.panStep,
  disabled: () => props.disabled,
  disableKeyboardA11y: () => props.disableKeyboardA11y,
  labelled: true,
});
const paneApi = useCanvasStagePane({ stage: stage.context });
const contentApi = useCanvasStageContent({ stage: stage.context });
const indicatorApi = useCanvasStageZoomIndicator({ stage: stage.context, settleDelay: 10 });

const { parts: { root } } = stage;
const { parts: { pane } } = paneApi;
const { parts: { content, contentBox } } = contentApi;
const { percent, announced, parts: { indicator, liveRegion } } = indicatorApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Photo stage"
    style="position: relative; width: 320px; height: 240px;"
  >
    <div v-bind="pane" :ref="pane.ref">
      <div v-bind="content" :ref="content.ref">
        <div v-bind="contentBox" :ref="contentBox.ref">
          <div data-child style="width: 320px; height: 240px;">
            Canvas item
          </div>
        </div>
      </div>
    </div>
    <div v-bind="indicator" :ref="indicator.ref">
      <span data-percent>{{ percent }}%</span>
      <span v-bind="liveRegion">{{ announced }}</span>
    </div>
  </div>
</template>

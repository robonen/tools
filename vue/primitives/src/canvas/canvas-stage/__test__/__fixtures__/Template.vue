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
    v-slot="{ props: rootProps }"
    as="template"
    aria-label="Photo stage"
    :default-viewport="defaultViewport"
    :content-width="contentWidth"
    :content-height="contentHeight"
    :fit-padding="fitPadding"
    :fit-on-ready="fitOnReady"
    :pan-step="panStep"
    :disabled="disabled"
    :disable-keyboard-a11y="disableKeyboardA11y"
  >
    <div
      class="mine-stage"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Photo stage"
      style="position: relative; width: 320px; height: 240px;"
    >
      <CanvasStagePane v-slot="{ props: paneProps }" as="template">
        <div class="mine-pane" v-bind="paneProps" :ref="paneProps.ref">
          <CanvasStageContent v-slot="{ props: contentProps, boxProps }" as="template">
            <div class="mine-content" v-bind="contentProps" :ref="contentProps.ref">
              <div v-bind="boxProps" :ref="boxProps.ref">
                <div data-child style="width: 320px; height: 240px;">
                  Canvas item
                </div>
              </div>
            </div>
          </CanvasStageContent>
        </div>
      </CanvasStagePane>
      <CanvasStageZoomIndicator v-slot="{ props: indProps, percent }" as="template" :settle-delay="10">
        <div class="mine-indicator" v-bind="indProps" :ref="indProps.ref">
          <span data-percent>{{ percent }}%</span>
        </div>
      </CanvasStageZoomIndicator>
    </div>
  </CanvasStageRoot>
</template>

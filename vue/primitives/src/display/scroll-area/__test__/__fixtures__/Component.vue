<script setup lang="ts">
import type { ScrollAreaType, ScrollDirection } from '../../index';
import { useTemplateRef } from 'vue';
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '../../index';

const props = withDefaults(defineProps<{
  type?: ScrollAreaType;
  dir?: ScrollDirection;
  verticalOnly?: boolean;
  shortContent?: boolean;
}>(), {
  type: 'always',
  dir: 'ltr',
  verticalOnly: false,
  shortContent: false,
});

const rootRef = useTemplateRef('rootRef');

function jumpMiddle() {
  rootRef.value?.scrollTo({ top: 150, left: props.dir === 'rtl' ? -150 : 150 });
}

function resetScroll() {
  rootRef.value?.scrollTopLeft();
}
</script>

<template>
  <div class="sa-fixture">
    <ScrollAreaRoot
      ref="rootRef"
      :type="type"
      :dir="dir"
      class="sa-root"
      style="width: 120px; height: 120px; overflow: hidden;"
    >
      <ScrollAreaViewport
        aria-label="Release notes"
        style="width: 100%; height: 100%;"
      >
        <div
          :style="{
            width: shortContent || verticalOnly ? '80px' : '420px',
            height: shortContent ? '60px' : '420px',
          }"
        >
          Scrollable payload
        </div>
      </ScrollAreaViewport>

      <ScrollAreaScrollbar
        orientation="vertical"
        style="width: 12px;"
      >
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>

      <ScrollAreaScrollbar
        v-if="!verticalOnly"
        orientation="horizontal"
        style="height: 12px;"
      >
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>

      <ScrollAreaCorner v-if="!verticalOnly" />
    </ScrollAreaRoot>

    <button
      type="button"
      data-jump
      @click="jumpMiddle"
    >
      Jump
    </button>
    <button
      type="button"
      data-reset
      @click="resetScroll"
    >
      Reset
    </button>
  </div>
</template>

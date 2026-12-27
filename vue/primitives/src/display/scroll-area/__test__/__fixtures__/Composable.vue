<script setup lang="ts">
import type { ScrollAreaType, ScrollDirection } from '../../index';
import {
  useScrollArea,
  useScrollAreaCorner,
  useScrollAreaScrollbar,
  useScrollAreaThumb,
  useScrollAreaViewport,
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

const sa = useScrollArea({
  type: () => props.type,
  dir: () => props.dir,
});

const vp = useScrollAreaViewport({ scrollArea: sa });
const sbY = useScrollAreaScrollbar({ scrollArea: sa, orientation: 'vertical' });
const thumbY = useScrollAreaThumb({ scrollbar: sbY });
const sbX = useScrollAreaScrollbar({
  scrollArea: sa,
  orientation: 'horizontal',
  enabled: () => !props.verticalOnly,
});
const thumbX = useScrollAreaThumb({ scrollbar: sbX });
const corner = useScrollAreaCorner({ scrollArea: sa });

const { parts: { root } } = sa;
const { parts: { viewport, content } } = vp;
const { isPresent: yPresent, parts: { scrollbar: barY } } = sbY;
const { isPresent: yThumbPresent, parts: { thumb: handleY } } = thumbY;
const { isPresent: xPresent, parts: { scrollbar: barX } } = sbX;
const { isPresent: xThumbPresent, parts: { thumb: handleX } } = thumbX;
const { rendered: cornerRendered, parts: { corner: cornerPart } } = corner;

function jumpMiddle() {
  sa.scrollTo({ top: 150, left: props.dir === 'rtl' ? -150 : 150 });
}
</script>

<template>
  <div class="sa-fixture">
    <div
      v-bind="root"
      :ref="root.ref"
      class="sa-root"
      style="width: 120px; height: 120px; overflow: hidden;"
    >
      <div
        v-bind="viewport"
        :ref="viewport.ref"
        aria-label="Release notes"
        style="width: 100%; height: 100%;"
      >
        <div
          v-bind="content"
          :ref="content.ref"
        >
          <div
            :style="{
              width: shortContent || verticalOnly ? '80px' : '420px',
              height: shortContent ? '60px' : '420px',
            }"
          >
            Scrollable payload
          </div>
        </div>
      </div>

      <div
        v-if="yPresent"
        v-bind="barY"
        :ref="barY.ref"
        style="width: 12px;"
      >
        <div
          v-if="yThumbPresent"
          v-bind="handleY"
          :ref="handleY.ref"
        />
      </div>

      <div
        v-if="!verticalOnly && xPresent"
        v-bind="barX"
        :ref="barX.ref"
        style="height: 12px;"
      >
        <div
          v-if="xThumbPresent"
          v-bind="handleX"
          :ref="handleX.ref"
        />
      </div>

      <div
        v-if="!verticalOnly && cornerRendered"
        v-bind="cornerPart"
        :ref="cornerPart.ref"
      />
    </div>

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
      @click="sa.scrollTopLeft()"
    >
      Reset
    </button>
  </div>
</template>

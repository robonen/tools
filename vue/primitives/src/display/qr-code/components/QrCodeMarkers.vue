<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { MarkerCorner, QrMarkerBall, QrMarkerFrame } from '../composables/utils';

/**
 * Renders all three finder ("eye") patterns inside `QrCodeRoot` with shared
 * `frame`, `ball`, and `radius` settings.
 */
export interface QrCodeMarkersProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Outer ring shape for every marker. @default 'square' */
  frame?: QrMarkerFrame;
  /** Inner ball shape for every marker. @default 'square' */
  ball?: QrMarkerBall;
  /** Roundness in `[0, 1]` for `'rounded'` shapes. @default 0.5 */
  radius?: number;
  /** @default 'g' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { useSlots } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectQrCodeContext } from '../composables/context';
import { useQrCodeMarkers } from '../composables/useQrCodeParts';
import QrCodeMarker from './QrCodeMarker.vue';

const props = withDefaults(defineProps<QrCodeMarkersProps>(), {
  as: 'g',
});

const slots = useSlots();

const api = useQrCodeMarkers({
  qrCode: injectQrCodeContext(),
  frame: () => props.frame,
  ball: () => props.ball,
  radius: () => props.radius,
});

defineExpose({
  $el: api.element,
  element: api.element,
  items: api.items,
});

const { items } = api;
const { markers } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    corner?: MarkerCorner;
    x?: number;
    y?: number;
    cx?: number;
    cy?: number;
  }) => unknown;
  frame?: (props: { corner: MarkerCorner; x: number; y: number; cx: number; cy: number }) => unknown;
  ball?: (props: { corner: MarkerCorner; x: number; y: number; cx: number; cy: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="markers">
    <slot :props="markers" />
  </TemplateMerge>
  <g v-else-if="as === 'g'" v-bind="markers" :ref="markers.ref">
    <template v-for="entry in items" :key="entry.corner">
      <slot
        v-if="slots.default"
        :props="markers"
        :corner="entry.corner"
        :x="entry.x"
        :y="entry.y"
        :cx="entry.cx"
        :cy="entry.cy"
      />
      <QrCodeMarker
        v-else
        :corner="entry.corner"
        :frame="props.frame"
        :ball="props.ball"
        :radius="props.radius"
      >
        <template v-if="slots.frame" #frame="scope">
          <slot name="frame" v-bind="scope" :corner="entry.corner" />
        </template>
        <template v-if="slots.ball" #ball="scope">
          <slot name="ball" v-bind="scope" :corner="entry.corner" />
        </template>
      </QrCodeMarker>
    </template>
  </g>
  <component :is="as" v-else v-bind="markers" :ref="markers.ref">
    <template v-for="entry in items" :key="entry.corner">
      <slot
        v-if="slots.default"
        :props="markers"
        :corner="entry.corner"
        :x="entry.x"
        :y="entry.y"
        :cx="entry.cx"
        :cy="entry.cy"
      />
      <QrCodeMarker
        v-else
        :corner="entry.corner"
        :frame="props.frame"
        :ball="props.ball"
        :radius="props.radius"
      >
        <template v-if="slots.frame" #frame="scope">
          <slot name="frame" v-bind="scope" :corner="entry.corner" />
        </template>
        <template v-if="slots.ball" #ball="scope">
          <slot name="ball" v-bind="scope" :corner="entry.corner" />
        </template>
      </QrCodeMarker>
    </template>
  </component>
</template>

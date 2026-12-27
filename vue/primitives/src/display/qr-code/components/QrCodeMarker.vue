<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { MarkerCorner, QrMarkerBall, QrMarkerFrame } from '../composables/utils';

/**
 * Single 7×7 finder ("eye") pattern inside `QrCodeRoot`, composed of an outer
 * `#frame` ring and an inner `#ball`.
 */
export interface QrCodeMarkerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Which finder corner to draw. @default 'top-left' */
  corner?: MarkerCorner;
  /** Explicit X module coordinate overriding `corner`. */
  x?: number;
  /** Explicit Y module coordinate overriding `corner`. */
  y?: number;
  /** Outer ring shape. @default 'square' */
  frame?: QrMarkerFrame;
  /** Inner ball shape. @default 'square' */
  ball?: QrMarkerBall;
  /** Roundness in `[0, 1]` for `'rounded'` shapes. @default 0.5 */
  radius?: number;
  /** @default 'g' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectQrCodeContext } from '../composables/context';
import { useQrCodeMarker } from '../composables/useQrCodeParts';

const props = withDefaults(defineProps<QrCodeMarkerProps>(), {
  as: 'g',
});

const api = useQrCodeMarker({
  qrCode: injectQrCodeContext(),
  corner: () => props.corner,
  x: () => props.x,
  y: () => props.y,
  frame: () => props.frame,
  ball: () => props.ball,
  radius: () => props.radius,
});

defineExpose({
  $el: api.element,
  element: api.element,
  origin: api.origin,
});

const { origin } = api;
const { marker, frame: framePart, ball: ballPart } = api.parts;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
  frame?: (props: { x: number; y: number; cx: number; cy: number }) => unknown;
  ball?: (props: { x: number; y: number; cx: number; cy: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="marker">
    <slot :props="marker" />
  </TemplateMerge>
  <g v-else-if="as === 'g'" v-bind="marker" :ref="marker.ref">
    <slot name="frame" v-bind="origin">
      <path v-bind="framePart" />
    </slot>
    <slot name="ball" v-bind="origin">
      <path v-bind="ballPart" />
    </slot>
  </g>
  <component :is="as" v-else v-bind="marker" :ref="marker.ref">
    <slot name="frame" v-bind="origin">
      <path v-bind="framePart" />
    </slot>
    <slot name="ball" v-bind="origin">
      <path v-bind="ballPart" />
    </slot>
  </component>
</template>

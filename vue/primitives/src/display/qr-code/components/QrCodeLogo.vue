<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Overlays a logo inside `QrCodeRoot` (centered by default) and knocks out the
 * underlying data modules so the logo sits in clean space.
 */
export interface QrCodeLogoProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Image URL rendered as an SVG `<image>`. */
  src?: string;
  /** Logo extent as a fraction of code size in `[0, 1]`. @default 0.25 */
  size?: number;
  /** Center X in module units. */
  x?: number;
  /** Center Y in module units. */
  y?: number;
  /** Extra cleared padding around the logo in module units. @default 1 */
  padding?: number;
  /** Clear modules behind the logo. @default true */
  knockout?: boolean;
  /** @default 'g' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectQrCodeContext } from '../composables/context';
import { useQrCodeLogo } from '../composables/useQrCodeParts';

const props = withDefaults(defineProps<QrCodeLogoProps>(), {
  knockout: undefined,
  as: 'g',
});

const api = useQrCodeLogo({
  qrCode: injectQrCodeContext(),
  src: () => props.src,
  size: () => props.size,
  x: () => props.x,
  y: () => props.y,
  padding: () => props.padding,
  knockout: () => props.knockout,
});

defineExpose({
  $el: api.element,
  element: api.element,
  area: api.area,
});

const { area, src: resolvedSrc } = api;
const { logo, image } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    x: number;
    y: number;
    width: number;
    height: number;
    cx: number;
    cy: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="logo">
    <slot :props="logo" v-bind="area" />
  </TemplateMerge>
  <g v-else-if="as === 'g'" v-bind="logo" :ref="logo.ref">
    <image v-if="resolvedSrc" v-bind="image" />
    <slot :props="logo" v-bind="area" />
  </g>
  <component :is="as" v-else v-bind="logo" :ref="logo.ref">
    <image v-if="resolvedSrc" v-bind="image" />
    <slot :props="logo" v-bind="area" />
  </component>
</template>

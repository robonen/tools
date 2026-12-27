<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Full-bleed SVG `<rect>` covering the QR matrix and quiet zone.
 */
export interface QrCodeBackgroundProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Fill applied to the `<rect>`. @default 'none' */
  fill?: string;
  /** Corner radius in module units. @default 0 */
  radius?: number;
  /** @default 'rect' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectQrCodeContext } from '../composables/context';
import { useQrCodeBackground } from '../composables/useQrCodeParts';

const props = withDefaults(defineProps<QrCodeBackgroundProps>(), {
  as: 'rect',
});

const api = useQrCodeBackground({
  qrCode: injectQrCodeContext(),
  fill: () => props.fill,
  radius: () => props.radius,
});

defineExpose({
  $el: api.element,
  element: api.element,
  rect: api.rect,
});

const { background } = api.parts;

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="background">
    <slot :props="background" />
  </TemplateMerge>
  <rect v-else-if="as === 'rect'" v-bind="background" :ref="background.ref" />
  <component :is="as" v-else v-bind="background" :ref="background.ref">
    <slot :props="background" />
  </component>
</template>

<script lang="ts">
import type { QrCode } from '@robonen/encoding';
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { QrCodeErrorCorrection, QrCodeMargin } from '../composables/context';
import type { MarkerPlacement } from '../composables/utils';

/**
 * Root `<svg role="img">` of a headless QR code: encodes `value` via
 * `@robonen/encoding` into a module-unit coordinate space shared by
 * `QrCodeBackground`, `QrCodeCells`, `QrCodeMarker`/`QrCodeMarkers`, and
 * `QrCodeLogo`.
 */
export interface QrCodeRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Text payload to encode. */
  value: string;
  /** Error-correction level (`'L' | 'M' | 'Q' | 'H'`). @default 'M' */
  errorCorrection?: QrCodeErrorCorrection;
  /** Quiet-zone width in modules (number or per-side object). @default 4 */
  margin?: number | Partial<QrCodeMargin>;
  /** Smallest QR version (1–40). @default 1 */
  minVersion?: number;
  /** Largest QR version (1–40). @default 40 */
  maxVersion?: number;
  /** Mask pattern (0–7), or `-1` for auto. @default -1 */
  mask?: number;
  /** Automatically boost ECC level when data still fits. @default true */
  boostEcc?: boolean;
  /** Accessible name rendered as `aria-label` on `<svg role="img">`. */
  label?: string;
  /**
   * Element to render: `'svg'` (default), another tag/component, or
   * `'template'` to merge onto your own `<svg>` via slot `props`.
   *
   * @default 'svg'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideQrCodeContext } from '../composables/context';
import { useQrCode } from '../composables/useQrCode';

const props = withDefaults(defineProps<QrCodeRootProps>(), {
  boostEcc: undefined,
  as: 'svg',
});

const api = useQrCode({
  value: () => props.value,
  errorCorrection: () => props.errorCorrection,
  margin: () => props.margin,
  minVersion: () => props.minVersion,
  maxVersion: () => props.maxVersion,
  mask: () => props.mask,
  boostEcc: () => props.boostEcc,
  label: () => props.label,
});

provideQrCodeContext(api);

defineExpose({
  $el: api.element,
  element: api.element,
  qr: api.qr,
  size: api.size,
  version: api.version,
});

const { qr, size, markers } = api;
const { root } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    qr: QrCode;
    size: number;
    markers: MarkerPlacement[];
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :qr="qr" :size="size" :markers="markers" />
  </TemplateMerge>
  <svg v-else-if="as === 'svg'" v-bind="root" :ref="root.ref">
    <slot :props="root" :qr="qr" :size="size" :markers="markers" />
  </svg>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :qr="qr" :size="size" :markers="markers" />
  </component>
</template>

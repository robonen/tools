<script setup lang="ts">
import type { QrCellPattern } from '../../index';
import { shallowRef } from 'vue';
import {
  useQrCode,
  useQrCodeBackground,
  useQrCodeCells,
  useQrCodeLogo,
  useQrCodeMarker,
} from '../../index';

const props = withDefaults(defineProps<{
  initialValue?: string;
  initialPattern?: QrCellPattern;
}>(), {
  initialValue: 'https://example.com',
  initialPattern: 'square',
});

const payload = shallowRef(props.initialValue);
const cellPattern = shallowRef<QrCellPattern>(props.initialPattern);

const qrCode = useQrCode({
  value: payload,
  errorCorrection: 'H',
  label: 'Repository QR code',
});

const { parts: { root } } = qrCode;
const { parts: { background } } = useQrCodeBackground({ qrCode, fill: '#ffffff', radius: 1 });
const { parts: { path: cellsPathPart } } = useQrCodeCells({ qrCode, pattern: cellPattern });
const tl = useQrCodeMarker({ qrCode, corner: 'top-left', frame: 'rounded', ball: 'circle' });
const tr = useQrCodeMarker({ qrCode, corner: 'top-right', frame: 'rounded', ball: 'circle' });
const bl = useQrCodeMarker({ qrCode, corner: 'bottom-left', frame: 'rounded', ball: 'circle' });
const logo = useQrCodeLogo({ qrCode, size: 0.2, padding: 1 });
</script>

<template>
  <div class="qr-host">
    <button type="button" data-dot @click="cellPattern = 'dot'">
      Dot
    </button>
    <button type="button" data-long @click="payload = 'https://example.com/documentation/getting-started/vapor'">
      Long URL
    </button>

    <svg v-bind="root" :ref="root.ref" class="qr-svg">
      <rect v-bind="background" :ref="background.ref" />
      <path v-bind="cellsPathPart" :ref="cellsPathPart.ref" />
      <g v-bind="tl.parts.marker.value" :ref="tl.parts.marker.value.ref">
        <path v-bind="tl.parts.frame.value" />
        <path v-bind="tl.parts.ball.value" />
      </g>
      <g v-bind="tr.parts.marker.value" :ref="tr.parts.marker.value.ref">
        <path v-bind="tr.parts.frame.value" />
        <path v-bind="tr.parts.ball.value" />
      </g>
      <g v-bind="bl.parts.marker.value" :ref="bl.parts.marker.value.ref">
        <path v-bind="bl.parts.frame.value" />
        <path v-bind="bl.parts.ball.value" />
      </g>
      <g v-bind="logo.parts.logo.value" :ref="logo.parts.logo.value.ref">
        <circle :cx="logo.area.value.cx" :cy="logo.area.value.cy" :r="logo.area.value.width / 2" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
import type { QrCellPattern } from '../../index';
import { shallowRef } from 'vue';
import {
  QrCodeBackground,
  QrCodeCells,
  QrCodeLogo,
  QrCodeMarkers,
  QrCodeRoot,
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
</script>

<template>
  <div class="qr-host">
    <button type="button" data-dot @click="cellPattern = 'dot'">
      Dot
    </button>
    <button type="button" data-long @click="payload = 'https://example.com/documentation/getting-started/vapor'">
      Long URL
    </button>

    <QrCodeRoot
      :value="payload"
      error-correction="H"
      label="Repository QR code"
      class="qr-svg"
    >
      <QrCodeBackground fill="#ffffff" :radius="1" />
      <QrCodeCells :pattern="cellPattern" />
      <QrCodeMarkers frame="rounded" ball="circle" />
      <QrCodeLogo v-slot="{ cx, cy, width }" :size="0.2" :padding="1">
        <circle :cx="cx" :cy="cy" :r="width / 2" />
      </QrCodeLogo>
    </QrCodeRoot>
  </div>
</template>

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
      v-slot="{ props: rootProps }"
      as="template"
      :value="payload"
      error-correction="H"
      label="Repository QR code"
    >
      <svg v-bind="rootProps" :ref="rootProps.ref" class="qr-svg custom-qr-svg">
        <QrCodeBackground v-slot="{ props: bgProps }" as="template" fill="#ffffff" :radius="1">
          <rect v-bind="bgProps" :ref="bgProps.ref" class="custom-qr-bg" />
        </QrCodeBackground>
        <QrCodeCells v-slot="{ props: cellProps }" as="template" :pattern="cellPattern">
          <path v-bind="cellProps" :ref="cellProps.ref" class="custom-qr-cells" />
        </QrCodeCells>
        <QrCodeMarkers frame="rounded" ball="circle" />
        <QrCodeLogo v-slot="{ props: logoProps, cx, cy, width }" as="template" :size="0.2" :padding="1">
          <g v-bind="logoProps" :ref="logoProps.ref" class="custom-qr-logo">
            <circle :cx="cx" :cy="cy" :r="width / 2" />
          </g>
        </QrCodeLogo>
      </svg>
    </QrCodeRoot>
  </div>
</template>

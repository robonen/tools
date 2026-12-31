<script setup lang="ts">
import { ref } from 'vue';
import {
  QrCodeBackground,
  QrCodeCells,
  QrCodeLogo,
  QrCodeMarker,
  QrCodeMarkers,
  QrCodeRoot,
} from '@robonen/primitives';
import type { QrCellPattern, QrMarkerBall, QrMarkerFrame } from '@robonen/primitives';

const value = ref('https://github.com/robonen/tools');

const pattern = ref<QrCellPattern>('fluid');
const frame = ref<QrMarkerFrame>('rounded');
const ball = ref<QrMarkerBall>('circle');

const patterns: QrCellPattern[] = ['square', 'dot', 'rounded', 'fluid'];
const frames: QrMarkerFrame[] = ['square', 'rounded', 'circle'];
const balls: QrMarkerBall[] = ['square', 'rounded', 'circle', 'diamond'];
</script>

<template>
  <div class="flex w-full max-w-xl flex-col gap-4 text-fg">
    <!-- Interactive playground -->
    <div class="demo-card flex flex-col items-center gap-5 p-5 sm:flex-row sm:items-start">
      <div class="rounded-xl border border-border bg-bg-subtle p-3 shrink-0">
        <QrCodeRoot
          :value="value"
          error-correction="H"
          class="size-40 text-fg"
        >
          <QrCodeBackground fill="transparent" :radius="2" />
          <QrCodeCells :pattern="pattern" :radius="0.6" class="fill-current" />
          <QrCodeMarkers :frame="frame" :ball="ball" :radius="0.5" class="fill-accent" />
          <QrCodeLogo v-slot="{ cx, cy, width }" :size="0.22" :padding="1.5">
            <circle :cx="cx" :cy="cy" :r="width / 2" class="fill-bg-elevated" />
            <text
              :x="cx"
              :y="cy"
              text-anchor="middle"
              dominant-baseline="central"
              :font-size="width * 0.7"
              class="fill-fg"
              style="font-family: ui-sans-serif, system-ui; font-weight: 700"
            >
              R
            </text>
          </QrCodeLogo>
        </QrCodeRoot>
      </div>

      <div class="flex w-full flex-col gap-3 text-sm">
        <label class="flex flex-col gap-1">
          <span class="demo-label">Value</span>
          <input
            v-model="value"
            class="demo-input py-1.5 text-xs font-mono"
          >
        </label>
        <label class="flex flex-col gap-1">
          <span class="demo-label">Cell pattern</span>
          <select v-model="pattern" class="demo-input py-1.5 text-xs">
            <option v-for="p in patterns" :key="p" :value="p">{{ p }}</option>
          </select>
        </label>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="flex flex-col gap-1">
            <span class="demo-label">Marker frame</span>
            <select v-model="frame" class="demo-input py-1.5 text-xs">
              <option v-for="f in frames" :key="f" :value="f">{{ f }}</option>
            </select>
          </label>
          <label class="flex flex-col gap-1">
            <span class="demo-label">Marker ball</span>
            <select v-model="ball" class="demo-input py-1.5 text-xs">
              <option v-for="b in balls" :key="b" :value="b">{{ b }}</option>
            </select>
          </label>
        </div>
      </div>
    </div>

    <!-- Preset variations -->
    <div class="grid grid-cols-3 gap-3">
      <div class="demo-card flex flex-col items-center gap-2 p-3">
        <QrCodeRoot value="dots" class="size-24 text-fg">
          <QrCodeCells pattern="dot" :gap="0.2" class="fill-current" />
          <QrCodeMarkers frame="circle" ball="circle" class="fill-current" />
        </QrCodeRoot>
        <span class="font-mono text-[11px] text-fg-subtle">dot · circle</span>
      </div>

      <div class="demo-card flex flex-col items-center gap-2 p-3">
        <QrCodeRoot value="fluid" class="size-24 text-fg">
          <QrCodeCells pattern="fluid" :radius="1" class="fill-current" />
          <QrCodeMarkers frame="rounded" ball="rounded" :radius="0.6" class="fill-current" />
        </QrCodeRoot>
        <span class="font-mono text-[11px] text-fg-subtle">fluid · rounded</span>
      </div>

      <div class="demo-card flex flex-col items-center gap-2 p-3">
        <QrCodeRoot value="per-corner" class="size-24 text-fg">
          <QrCodeCells pattern="rounded" :radius="0.4" class="fill-current" />
          <QrCodeMarker corner="top-left" frame="circle" ball="circle" class="fill-rose-500" />
          <QrCodeMarker corner="top-right" frame="rounded" ball="diamond" :radius="0.5" class="fill-amber-500" />
          <QrCodeMarker corner="bottom-left" frame="square" ball="square" class="fill-sky-500" />
        </QrCodeRoot>
        <span class="font-mono text-[11px] text-fg-subtle">per-corner</span>
      </div>
    </div>
  </div>
</template>

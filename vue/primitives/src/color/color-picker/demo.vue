<script setup lang="ts">
import type { HSVA } from '@robonen/primitives';
import { hsvToRgb } from '@robonen/primitives';
import { ref } from 'vue';
import { AlphaSliderRoot, AlphaSliderThumb } from '../alpha-slider';
import { ColorAreaRoot, ColorAreaThumb } from '../color-area';
import { ColorSwatch } from '../color-swatch';
import { HueSliderRoot, HueSliderThumb } from '../hue-slider';
import { ColorPickerContent, ColorPickerEyeDropper, ColorPickerRoot, ColorPickerTrigger } from './index';

const color = ref('#f97316');
const presets = ['#f97316', '#ef4444', '#eab308', '#10b981', '#3b82f6', '#a855f7'];

function hueRgb(hsva: HSVA): string {
  const { r, g, b } = hsvToRgb({ h: hsva.h, s: 1, v: 1 });
  return `rgb(${r}, ${g}, ${b})`;
}
function rgbStr(hsva: HSVA): string {
  const { r, g, b } = hsvToRgb(hsva);
  return `rgb(${r}, ${g}, ${b})`;
}
function alphaGradient(hsva: HSVA): string {
  const { r, g, b } = hsvToRgb(hsva);
  return `linear-gradient(to right, rgba(${r},${g},${b},0), rgb(${r},${g},${b}))`;
}

const HUE_GRADIENT
  = 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)';

const CHECKER = {
  backgroundImage:
    'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
  backgroundSize: '10px 10px',
  backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0',
  backgroundColor: '#fff',
} as const;
</script>

<template>
  <div class="demo-card flex items-center gap-4 p-4 text-fg">
    <ColorPickerRoot v-slot="{ hsva, setColor }" v-model="color">
      <ColorPickerTrigger class="demo-btn gap-2.5 font-mono text-xs">
        <ColorSwatch :value="color" class="h-4 w-4 rounded border border-border shadow-2xs" />
        <span>{{ color }}</span>
      </ColorPickerTrigger>

      <ColorPickerContent class="z-50 w-64 space-y-3 rounded-xl border border-border bg-bg-elevated p-3.5 text-fg shadow-xl outline-none">
        <ColorAreaRoot
          :model-value="hsva"
          class="relative block h-36 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-lg border border-border"
          :style="{ backgroundColor: hueRgb(hsva) }"
          @update:model-value="next => setColor(next)"
        >
          <div class="pointer-events-none absolute inset-0" style="background: linear-gradient(to right, #fff, transparent)" />
          <div class="pointer-events-none absolute inset-0" style="background: linear-gradient(to top, #000, transparent)" />
          <ColorAreaThumb
            class="absolute z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md outline-none ring-1 ring-black/25 focus-visible:ring-2 focus-visible:ring-ring"
            :style="{ backgroundColor: rgbStr(hsva) }"
          />
        </ColorAreaRoot>

        <HueSliderRoot
          :model-value="hsva"
          class="relative block h-3.5 w-full cursor-pointer touch-none select-none rounded-full border border-border"
          :style="{ background: HUE_GRADIENT }"
          @update:model-value="next => setColor(next)"
        >
          <HueSliderThumb
            class="absolute top-1/2 z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md outline-none ring-1 ring-black/25 focus-visible:ring-2 focus-visible:ring-ring"
            :style="{ backgroundColor: hueRgb(hsva) }"
          />
        </HueSliderRoot>

        <AlphaSliderRoot
          :model-value="hsva"
          class="relative block h-3.5 w-full cursor-pointer touch-none select-none rounded-full border border-border"
          :style="CHECKER"
          @update:model-value="next => setColor(next)"
        >
          <div class="pointer-events-none absolute inset-0 rounded-full" :style="{ backgroundImage: alphaGradient(hsva) }" />
          <AlphaSliderThumb
            class="absolute top-1/2 z-10 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md outline-none ring-1 ring-black/25 focus-visible:ring-2 focus-visible:ring-ring"
            :style="{ backgroundColor: rgbStr(hsva) }"
          />
        </AlphaSliderRoot>

        <div class="flex items-center gap-1.5 pt-0.5">
          <button
            v-for="preset in presets"
            :key="preset"
            type="button"
            :aria-label="`Preset ${preset}`"
            class="h-5 w-5 cursor-pointer rounded border border-border transition-transform hover:scale-110"
            :style="{ backgroundColor: preset }"
            @click="setColor(preset)"
          />
        </div>

        <div class="flex items-center justify-between border-t border-border pt-2.5 text-xs">
          <span class="font-mono text-fg-muted">{{ color }}</span>
          <ColorPickerEyeDropper class="demo-btn px-2 py-0.5 text-xs disabled:opacity-40">
            Eyedropper
          </ColorPickerEyeDropper>
        </div>
      </ColorPickerContent>
    </ColorPickerRoot>

    <div class="flex flex-col">
      <span class="text-xs font-medium text-fg">Accent swatch</span>
      <span class="font-mono text-xs text-fg-subtle">{{ color }}</span>
    </div>
  </div>
</template>

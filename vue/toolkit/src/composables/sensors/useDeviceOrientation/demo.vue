<script setup lang="ts">
import { computed } from 'vue';
import { useDeviceOrientation } from './index';

const { isSupported, requirePermissions, permissionGranted, ensurePermissions, isAbsolute, alpha, beta, gamma } = useDeviceOrientation();

function fmt(value: number | null): string {
  return value == null ? '—' : `${value.toFixed(1)}°`;
}

// Drive a compass needle from alpha (rotation around the z axis).
const compassRotation = computed(() => (alpha.value == null ? 0 : -alpha.value));

// Tilt a card in 3D using beta (front-back) and gamma (left-right).
const tiltStyle = computed(() => ({
  transform: `perspective(600px) rotateX(${(beta.value ?? 0) * 0.4}deg) rotateY(${(gamma.value ?? 0) * 0.4}deg)`,
}));

const angles = computed(() => [
  { key: 'alpha', label: 'α · z-axis', value: alpha.value },
  { key: 'beta', label: 'β · x-axis', value: beta.value },
  { key: 'gamma', label: 'γ · y-axis', value: gamma.value },
]);
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div v-if="!isSupported" class="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
      DeviceOrientationEvent is not supported in this browser.
    </div>

    <div v-else-if="requirePermissions && !permissionGranted" class="demo-card p-4 flex flex-col items-start gap-3">
      <p class="text-sm text-fg-muted">
        This browser asks before it shares the device's orientation.
      </p>
      <button type="button" class="demo-btn-primary" @click="ensurePermissions">
        Enable orientation access
      </button>
    </div>

    <template v-else>
      <div class="demo-card p-4 flex flex-col items-center gap-4">
        <div class="flex w-full items-center justify-between">
          <span class="demo-label">Device orientation</span>
          <span
            class="demo-badge"
          >
            <span class="size-1.5 rounded-full transition" :class="isAbsolute ? 'bg-emerald-500' : 'bg-sky-500'" />
            {{ isAbsolute ? 'Absolute' : 'Relative' }}
          </span>
        </div>

        <!-- Compass face + needle driven by alpha; card tilts via beta/gamma -->
        <div
          class="relative flex size-40 items-center justify-center rounded-full border-2 border-border-strong bg-bg-inset"
          :style="tiltStyle"
        >
          <span class="absolute top-1.5 text-[10px] font-bold text-fg">N</span>
          <span class="absolute bottom-1.5 text-[10px] text-fg-subtle">S</span>
          <span class="absolute left-2 text-[10px] text-fg-subtle">W</span>
          <span class="absolute right-2 text-[10px] text-fg-subtle">E</span>
          <div
            class="absolute bottom-1/2 left-1/2 h-14 w-1 -translate-x-1/2 origin-bottom rounded-full bg-accent transition-transform duration-150"
            :style="{ transform: `rotate(${compassRotation}deg)` }"
          />
          <div class="absolute size-2.5 rounded-full border border-bg-elevated bg-fg" />
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div v-for="angle in angles" :key="angle.key" class="rounded-lg border border-border bg-bg-inset p-2 text-center">
          <div class="demo-stat text-base">{{ fmt(angle.value) }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">{{ angle.label }}</div>
        </div>
      </div>

      <p class="text-xs text-fg-subtle">
        Tilt and rotate your device to move the compass needle and tilt the dial. Best viewed on a phone.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, effectScope, onScopeDispose, ref, shallowRef, watch } from 'vue';
import { useRafFn } from './index';

const fpsLimit = ref(0);

const position = ref(0);
const direction = ref(1);
const delta = shallowRef(0);
const fps = shallowRef(0);
const frames = ref(0);
const isActive = ref(true);

let scope: ReturnType<typeof effectScope> | undefined;
let currentToggle: (() => void) | undefined;

function mountLoop(autoStart: boolean) {
  scope?.stop();
  scope = effectScope();
  scope.run(() => {
    const controls = useRafFn(
      ({ delta: d }) => {
        delta.value = d;
        fps.value = d > 0 ? Math.round(1000 / d) : 0;
        frames.value++;

        // Bounce a marker across the track using real frame delta (px per second).
        position.value += direction.value * (d / 1000) * 120;

        if (position.value >= 100) {
          position.value = 100;
          direction.value = -1;
        }
        else if (position.value <= 0) {
          position.value = 0;
          direction.value = 1;
        }
      },
      { immediate: autoStart, fpsLimit: fpsLimit.value || undefined },
    );

    currentToggle = () => {
      controls.toggle();
      isActive.value = controls.isActive.value;
    };
    isActive.value = controls.isActive.value;
  });
}

mountLoop(true);

watch(fpsLimit, () => {
  mountLoop(isActive.value);
});

function toggle() {
  currentToggle?.();
}

onScopeDispose(() => scope?.stop());

const limitLabel = computed(() => (fpsLimit.value === 0 ? 'Unlimited' : `${fpsLimit.value} fps`));
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4 flex flex-col gap-4">
      <div class="flex items-center justify-between">
        <span class="demo-label">requestAnimationFrame</span>
        <span
          class="demo-badge"
        >
          <span class="size-1.5 rounded-full transition" :class="isActive ? 'bg-emerald-500' : 'bg-fg-subtle'" />
          {{ isActive ? 'Running' : 'Paused' }}
        </span>
      </div>

      <!-- The animated track: marker position is updated every frame -->
      <div class="relative mx-2.5 h-8 rounded-lg border border-border bg-bg-inset">
        <div
          class="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent shadow"
          :style="{ left: `${position}%` }"
        />
      </div>

      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-lg border border-border bg-bg-inset p-2 text-center">
          <div class="demo-stat text-lg">{{ fps }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">fps</div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-2 text-center">
          <div class="demo-stat text-lg">{{ delta.toFixed(1) }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">delta ms</div>
        </div>
        <div class="rounded-lg border border-border bg-bg-inset p-2 text-center">
          <div class="demo-stat text-lg">{{ frames }}</div>
          <div class="text-[10px] uppercase tracking-wide text-fg-subtle">frames</div>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <label class="demo-label" for="fps-limit">FPS limit</label>
        <span class="font-mono text-xs tabular-nums text-fg-muted">{{ limitLabel }}</span>
      </div>
      <input
        id="fps-limit"
        v-model.number="fpsLimit"
        type="range"
        min="0"
        max="60"
        step="5"
        class="w-full accent-accent cursor-pointer"
      >
      <p class="text-xs text-fg-subtle">Drag to cap frame execution rate in real time (0 = native refresh rate).</p>
    </div>

    <button
      type="button"
      class="demo-btn-primary"
      @click="toggle"
    >
      {{ isActive ? 'Pause loop' : 'Resume loop' }}
    </button>
  </div>
</template>

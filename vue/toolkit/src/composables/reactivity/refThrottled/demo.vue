<script setup lang="ts">
import { computed, effectScope, onScopeDispose, ref, watch } from 'vue';
import { refThrottled } from './index';

const delay = ref(500);

// A high-frequency source the throttled ref will rate-limit.
const source = ref(0);
const throttled = ref(0);

// Track how often each side actually updates so the savings are visible.
const sourceUpdates = ref(0);
const throttledUpdates = ref(0);

let scope: ReturnType<typeof effectScope> | undefined;

function bindThrottle() {
  scope?.stop();
  scope = effectScope();
  scope.run(() => {
    const inner = refThrottled(source, delay.value);
    throttled.value = inner.value;
    watch(inner, (val) => {
      throttled.value = val;
      throttledUpdates.value++;
    });
  });
}

bindThrottle();
watch(delay, bindThrottle);

const lag = computed(() => source.value - throttled.value);

let timer: ReturnType<typeof setInterval> | undefined;
const running = ref(false);

function tick() {
  source.value++;
  sourceUpdates.value++;
}

function start() {
  if (running.value)
    return;
  running.value = true;
  timer = setInterval(tick, 60);
}

function stop() {
  running.value = false;
  if (timer)
    clearInterval(timer);
  timer = undefined;
}

function reset() {
  stop();
  source.value = 0;
  throttled.value = 0;
  sourceUpdates.value = 0;
  throttledUpdates.value = 0;
  bindThrottle();
}

onScopeDispose(() => {
  stop();
  scope?.stop();
});
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="grid grid-cols-2 gap-3">
      <div class="demo-card p-4 flex flex-col gap-1">
        <span class="demo-label">Source</span>
        <span class="demo-stat text-3xl">{{ source }}</span>
        <span class="text-xs text-fg-muted">{{ sourceUpdates }} updates</span>
      </div>
      <div class="demo-card p-4 flex flex-col gap-1">
        <span class="demo-label">Throttled</span>
        <span class="font-mono text-3xl font-bold tabular-nums text-accent-text">{{ throttled }}</span>
        <span class="text-xs text-fg-muted">{{ throttledUpdates }} updates</span>
      </div>
    </div>

    <div class="rounded-lg border border-border bg-bg-inset p-3 flex items-center justify-between">
      <span class="demo-label">Lag behind source</span>
      <span class="font-mono text-sm tabular-nums text-fg">+{{ lag }}</span>
    </div>

    <label class="flex flex-col gap-1.5">
      <span class="demo-label">
        Throttle window: {{ delay }}ms
      </span>
      <input
        v-model.number="delay"
        type="range"
        min="100"
        max="1500"
        step="100"
        class="w-full accent-accent cursor-pointer"
      >
      <span class="text-xs text-fg-subtle">Applies live — increase window while running to widen the update gap</span>
    </label>

    <div class="flex gap-2">
      <button
        type="button"
        :disabled="running"
        class="demo-btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
        @click="start"
      >
        Run (60ms)
      </button>
      <button
        type="button"
        :disabled="!running"
        class="demo-btn disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
        @click="stop"
      >
        Pause
      </button>
      <button
        type="button"
        class="demo-btn"
        @click="reset"
      >
        Reset
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { ChangeDetails } from './index';
import { useControllable } from './index';

// Uncontrolled: keeps its own state
const uncontrolled = useControllable({ defaultValue: 0 });

// Controlled by a ref, with a veto above 5
const owned = ref(0);
const log = ref<string[]>([]);
const controlled = useControllable<number, 'button'>({
  value: owned,
  defaultValue: 0,
  onBeforeChange: (next, details) => {
    if (next > 5)
      details.cancel();
  },
  onChange: (next, details: ChangeDetails<'button'>) => {
    log.value = [`${next} (${details.reason}, ${details.source})`, ...log.value].slice(0, 4);
  },
});
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4">
      <p class="demo-label">
        Uncontrolled
      </p>
      <div class="mt-3 flex items-center justify-between gap-3">
        <span class="font-mono text-sm tabular-nums">{{ uncontrolled.value.value }}</span>
        <button type="button" class="demo-btn" @click="uncontrolled.set(uncontrolled.value.value + 1)">
          +1
        </button>
      </div>
    </div>

    <div class="demo-card p-4">
      <p class="demo-label">
        Controlled by a ref, changes above 5 are canceled
      </p>
      <div class="mt-3 flex items-center justify-between gap-3">
        <span class="font-mono text-sm tabular-nums">ref: {{ owned }}</span>
        <div class="flex gap-2">
          <button type="button" class="demo-btn-primary" @click="controlled.set(owned + 1, { reason: 'button', source: 'user' })">
            +1
          </button>
          <button type="button" class="demo-btn" @click="owned = 0">
            Reset ref
          </button>
        </div>
      </div>
      <ul class="mt-3 rounded-lg border border-border bg-bg-inset p-3 font-mono text-xs text-fg-muted">
        <li v-for="line in log" :key="line">
          {{ line }}
        </li>
        <li v-if="!log.length">
          no changes yet
        </li>
      </ul>
    </div>
  </div>
</template>

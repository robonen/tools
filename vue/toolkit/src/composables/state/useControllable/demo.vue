<script setup lang="ts">
import { ref } from 'vue';
import type { ChangeDetails } from './index';
import { useControllable } from './index';

// Uncontrolled: keeps its own state
const uncontrolled = useControllable({ defaultValue: 0 });

// Controlled by a ref, with a veto above 5
const owned = ref(0);
const vetoed = ref(false);
const log = ref<string[]>([]);
const controlled = useControllable<number, 'button'>({
  value: owned,
  defaultValue: 0,
  onBeforeChange: (next, details) => {
    if (next > 5) {
      vetoed.value = true;
      details.cancel();
    }
    else {
      vetoed.value = false;
    }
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
        <span class="demo-stat text-2xl">{{ uncontrolled.value.value }}</span>
        <button type="button" class="demo-btn" @click="uncontrolled.set(uncontrolled.value.value + 1)">
          +1
        </button>
      </div>
    </div>

    <div class="demo-card p-4">
      <div class="flex items-center justify-between gap-2">
        <p class="demo-label">
          Controlled (max 5 veto)
        </p>
        <span
          v-if="vetoed"
          class="inline-flex items-center rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-600 dark:text-amber-400"
        >
          vetoed &gt; 5
        </span>
      </div>
      <div class="mt-3 flex items-center justify-between gap-3">
        <span class="demo-stat text-2xl">{{ owned }}</span>
        <div class="flex gap-2">
          <button type="button" class="demo-btn-primary" @click="controlled.set(owned + 1, { reason: 'button', source: 'user' })">
            +1
          </button>
          <button type="button" class="demo-btn" @click="owned = 0; vetoed = false">
            Reset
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

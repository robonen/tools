<script setup lang="ts">
import { Presence } from '@robonen/primitives';
import { ref } from 'vue';

const open = ref(true);
</script>

<template>
  <div class="demo-card flex w-full max-w-sm flex-col gap-4 p-5 text-fg">
    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-semibold">Exit-aware mount</div>
        <div class="text-xs text-fg-subtle">Unmounts only after CSS animation ends</div>
      </div>

      <button type="button" class="demo-btn-primary text-xs" @click="open = !open">
        {{ open ? 'Hide' : 'Show' }}
      </button>
    </div>

    <div class="min-h-24 flex items-center justify-center rounded-xl border border-dashed border-border bg-bg-subtle p-4">
      <Presence :present="open">
        <div
          :data-state="open ? 'open' : 'closed'"
          class="presence-box w-full rounded-lg border border-border-strong bg-bg-elevated p-3.5 shadow-sm"
        >
          <div class="flex items-center justify-between text-xs">
            <span class="font-medium text-fg">Animated surface</span>
            <span class="font-mono text-[11px] text-fg-subtle">{{ open ? 'entering / idle' : 'leaving…' }}</span>
          </div>
          <p class="mt-1 text-xs text-fg-muted">
            Stays in the DOM during the 220ms exit keyframe, then cleanly unmounts.
          </p>
        </div>
      </Presence>
    </div>
  </div>
</template>

<style scoped>
.presence-box[data-state='open'] {
  animation: presence-in 200ms cubic-bezier(0.23, 1, 0.32, 1) both;
}
.presence-box[data-state='closed'] {
  animation: presence-out 220ms cubic-bezier(0.23, 1, 0.32, 1) both;
}

@keyframes presence-in {
  from { opacity: 0; transform: scale(0.95) translateY(4px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes presence-out {
  from { opacity: 1; transform: scale(1) translateY(0); }
  to { opacity: 0; transform: scale(0.95) translateY(4px); }
}
</style>

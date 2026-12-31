<script setup lang="ts">
import { DismissableLayer, DismissableLayerBranch } from '@robonen/primitives';
import { ref } from 'vue';

const open = ref(false);
const lastReason = ref('Click open, then press Escape or click outside.');
</script>

<template>
  <div class="demo-card flex w-full max-w-md flex-col gap-3 p-5 text-fg">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button
        v-if="!open"
        type="button"
        class="demo-btn-primary text-xs"
        @click="open = true; lastReason = 'Layer active — try outside click, Escape, or the safe branch.'"
      >
        Open layer
      </button>

      <DismissableLayerBranch v-if="open" class="inline-flex">
        <button
          type="button"
          class="demo-btn text-xs"
          @click="lastReason = 'Clicked inside DismissableLayerBranch — layer stayed open!'"
        >
          Safe branch button
        </button>
      </DismissableLayerBranch>

      <span class="font-mono text-[11px] text-fg-subtle">{{ open ? 'mounted' : 'dismissed' }}</span>
    </div>

    <DismissableLayer
      v-if="open"
      class="rounded-xl border border-border-strong bg-bg-subtle p-4 space-y-2"
      @escape-key-down="lastReason = 'Dismissed via Escape key.'"
      @pointer-down-outside="lastReason = 'Dismissed via outside pointer down.'"
      @focus-outside="lastReason = 'Dismissed via focus moving outside.'"
      @dismiss="open = false"
    >
      <div class="text-sm font-medium text-fg">Topmost dismissable surface</div>
      <p class="text-xs text-fg-muted leading-relaxed">
        Clicks inside this box or inside the <strong>Safe branch button</strong> keep it open. Clicking anywhere else or pressing <kbd class="rounded border border-border bg-bg-elevated px-1 font-mono text-[10px]">Esc</kbd> dismisses it.
      </p>
    </DismissableLayer>

    <p class="text-xs text-fg-muted">
      {{ lastReason }}
    </p>
  </div>
</template>

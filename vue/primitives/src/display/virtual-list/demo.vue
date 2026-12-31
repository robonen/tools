<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { VirtualListContent, VirtualListRoot } from './index';

const listRef = useTemplateRef<InstanceType<typeof VirtualListRoot>>('listRef');

const levels = ['INFO', 'WARN', 'OK'] as const;
const messages = ['Mounted virtual window', 'Cache hit ratio 99.4%', 'Synced reactive state', 'Flushed batch frame'];

const items = Array.from({ length: 50000 }, (_, i) => ({
  id: i,
  label: `Event #${i + 1}`,
  message: messages[i % messages.length]!,
  meta: levels[i % 3]!,
}));

function badgeClass(meta: string) {
  if (meta === 'WARN')
    return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
  if (meta === 'OK')
    return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
  return 'bg-bg-inset text-fg-muted border-border';
}
</script>

<template>
  <div class="demo-card w-full max-w-lg space-y-3 p-4 text-fg">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="demo-label">Event stream</span>
        <span class="demo-badge font-mono tabular-nums">50,000 rows</span>
      </div>
      <div class="flex gap-1.5">
        <button
          type="button"
          class="demo-btn px-2 py-1 font-mono text-xs"
          @click="listRef?.scrollTo(0)"
        >
          Top
        </button>
        <button
          type="button"
          class="demo-btn px-2 py-1 font-mono text-xs text-accent-text"
          @click="listRef?.scrollTo(24999, { align: 'center' })"
        >
          Jump #25,000
        </button>
        <button
          type="button"
          class="demo-btn px-2 py-1 font-mono text-xs"
          @click="listRef?.scrollTo(49999, { align: 'end' })"
        >
          End
        </button>
      </div>
    </div>

    <VirtualListRoot
      ref="listRef"
      aria-label="Event log"
      :items="items"
      :estimate-size="38"
      :gap="4"
      :get-item-key="item => item.id"
      style="height: 240px"
      class="h-60 rounded-lg border border-border bg-bg-subtle p-2"
    >
      <VirtualListContent v-slot="{ item }">
        <div class="flex h-9 items-center justify-between gap-3 rounded-md border border-border/70 bg-bg-elevated px-3 font-mono text-xs">
          <span class="shrink-0 font-medium text-fg tabular-nums">{{ (item as typeof items[number]).label }}</span>
          <span class="truncate font-sans text-fg-muted">{{ (item as typeof items[number]).message }}</span>
          <span
            class="shrink-0 rounded border px-1.5 py-0.25 text-[10px] font-medium"
            :class="badgeClass((item as typeof items[number]).meta)"
          >
            {{ (item as typeof items[number]).meta }}
          </span>
        </div>
      </VirtualListContent>
    </VirtualListRoot>
  </div>
</template>

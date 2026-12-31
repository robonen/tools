<script setup lang="ts">
import { ref } from 'vue';
import { SortableItem, SortableRoot } from './index';

const tasks = ref([
  { id: '1', label: 'Design API contract', tag: 'RFC' },
  { id: '2', label: 'Implement Vapor-ready composable', tag: 'L2' },
  { id: '3', label: 'Write SSR + axe tests', tag: 'QA' },
  { id: '4', label: 'Ship 1.0 release', tag: 'Release' },
]);
</script>

<template>
  <div class="demo-card w-full max-w-sm space-y-3 p-5 text-fg">
    <div class="space-y-1">
      <span class="demo-label">Task priority</span>
      <p class="text-xs text-fg-subtle">
        Drag rows or focus one and press <kbd class="rounded border border-border bg-bg-inset px-1 py-0.25 font-mono text-[10px]">Space</kbd> → <kbd class="rounded border border-border bg-bg-inset px-1 py-0.25 font-mono text-[10px]">↑↓</kbd> → <kbd class="rounded border border-border bg-bg-inset px-1 py-0.25 font-mono text-[10px]">Space</kbd>
      </p>
    </div>

    <SortableRoot v-model="tasks" aria-label="Task priority" class="space-y-1.5">
      <SortableItem
        v-for="(task, i) in tasks"
        :key="task.id"
        :index="i"
        class="flex cursor-grab items-center justify-between gap-3 rounded-lg border border-border bg-bg px-3 py-2.5 text-xs text-fg outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring data-[grabbed]:cursor-grabbing data-[grabbed]:border-accent data-[grabbed]:bg-accent-subtle/60 data-[grabbed]:shadow-md data-[over]:border-dashed data-[over]:border-accent"
      >
        <div class="flex items-center gap-2 min-w-0">
          <span aria-hidden="true" class="font-mono text-fg-subtle select-none">⋮⋮</span>
          <span class="truncate font-medium">{{ task.label }}</span>
        </div>
        <div class="flex shrink-0 items-center gap-1.5">
          <span class="demo-badge font-mono text-[10px]">{{ task.tag }}</span>
          <span class="font-mono text-fg-subtle tabular-nums">#{{ i + 1 }}</span>
        </div>
      </SortableItem>
    </SortableRoot>
  </div>
</template>

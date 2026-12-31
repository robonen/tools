<script setup lang="ts">
import { RovingFocusGroup, RovingFocusItem } from '@robonen/primitives';
import { ref } from 'vue';

const currentId = ref<string | null | undefined>('bold');
const loop = ref(true);

const tools = [
  { id: 'bold', label: 'Bold' },
  { id: 'italic', label: 'Italic' },
  { id: 'code', label: 'Code' },
  { id: 'locked', label: 'Locked', disabled: true },
  { id: 'link', label: 'Link' },
];
</script>

<template>
  <div class="demo-card flex w-full max-w-md flex-col gap-4 p-5 text-fg">
    <div class="flex items-center justify-between gap-3">
      <div>
        <div class="text-sm font-semibold">Single tab-stop navigation</div>
        <div class="text-xs text-fg-subtle">Use ← →, Home, and End to move focus</div>
      </div>

      <label class="inline-flex items-center gap-1.5 text-xs text-fg-muted cursor-pointer select-none">
        <input v-model="loop" type="checkbox" class="rounded">
        <span>loop</span>
      </label>
    </div>

    <RovingFocusGroup
      v-model:current-tab-stop-id="currentId"
      orientation="horizontal"
      :loop="loop"
      class="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-bg-subtle p-1.5"
    >
      <RovingFocusItem
        v-for="item in tools"
        :key="item.id"
        :tab-stop-id="item.id"
        :focusable="!item.disabled"
        :active="currentId === item.id"
        as="button"
        type="button"
        class="rounded-lg px-3 py-1.5 text-xs font-medium outline-none transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-ring data-[active]:bg-accent data-[active]:text-accent-fg text-fg-muted hover:text-fg data-[disabled]:opacity-35 data-[disabled]:cursor-not-allowed"
      >
        {{ item.label }}
      </RovingFocusItem>
    </RovingFocusGroup>

    <div class="flex items-center justify-between text-xs text-fg-subtle">
      <span>Active tab stop (`tabindex="0"`):</span>
      <code class="font-mono text-fg">{{ currentId ?? 'none' }}</code>
    </div>
  </div>
</template>

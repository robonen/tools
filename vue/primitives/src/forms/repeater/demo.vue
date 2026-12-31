<script setup lang="ts">
import { ref } from 'vue';
import { RepeaterAdd, RepeaterItem, RepeaterRemove, RepeaterRoot } from './index';

const links = ref([
  { label: 'Docs', url: 'https://example.com/docs' },
  { label: 'GitHub', url: 'https://github.com/example' },
]);
</script>

<template>
  <RepeaterRoot
    v-model="links"
    aria-label="Social links"
    :min="1"
    :max="5"
    :create-item="() => ({ label: '', url: '' })"
    class="demo-card w-full max-w-lg space-y-3 p-5 text-fg"
    v-slot="{ items, update }"
  >
    <div class="flex items-center justify-between">
      <span class="demo-label">Social links</span>
      <span class="demo-badge font-mono tabular-nums">{{ items.length }} / 5</span>
    </div>

    <div class="space-y-2">
      <RepeaterItem
        v-for="entry in items"
        :key="entry.key"
        :index="entry.index"
        class="flex flex-wrap sm:flex-nowrap items-center gap-2"
        v-slot="{ moveUp, moveDown }"
      >
        <input
          :value="entry.value.label"
          aria-label="Link label"
          placeholder="Label"
          class="w-24 sm:w-28 shrink-0 rounded-lg border border-border bg-bg px-2.5 py-1.5 text-xs text-fg focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
          @input="e => update(entry.index, { ...entry.value, label: (e.target as HTMLInputElement).value })"
        >
        <input
          :value="entry.value.url"
          aria-label="Link URL"
          placeholder="https://..."
          class="min-w-36 flex-1 rounded-lg border border-border bg-bg px-2.5 py-1.5 font-mono text-xs text-fg focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
          @input="e => update(entry.index, { ...entry.value, url: (e.target as HTMLInputElement).value })"
        >
        <button
          v-bind="moveUp"
          :ref="moveUp.ref"
          aria-label="Move link up"
          class="demo-btn h-8 w-8 shrink-0 p-0 text-xs disabled:opacity-30"
        >
          ↑
        </button>
        <button
          v-bind="moveDown"
          :ref="moveDown.ref"
          aria-label="Move link down"
          class="demo-btn h-8 w-8 shrink-0 p-0 text-xs disabled:opacity-30"
        >
          ↓
        </button>
        <RepeaterRemove
          aria-label="Remove link"
          class="demo-btn h-8 w-8 shrink-0 p-0 text-xs text-red-600 dark:text-red-400 disabled:opacity-30"
        >
          ×
        </RepeaterRemove>
      </RepeaterItem>
    </div>

    <RepeaterAdd class="demo-btn text-xs disabled:opacity-40">
      + Add link
    </RepeaterAdd>
  </RepeaterRoot>
</template>

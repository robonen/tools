<script setup lang="ts">
import { computed, ref } from 'vue';
import { useKeymap } from './index';

type Action = 'next' | 'prev' | 'first' | 'last';

const items = ['Inbox', 'Starred', 'Sent', 'Drafts', 'Archive'];
const index = ref(0);
const vimKeys = ref(false);

const { resolve } = useKeymap<Action>(
  { ArrowDown: 'next', ArrowUp: 'prev', Home: 'first', End: 'last' },
  computed(() => (vimKeys.value ? { j: 'next', k: 'prev', ArrowDown: null, ArrowUp: null } : undefined)),
);

const lastAction = ref<string>('—');

function onKeydown(event: KeyboardEvent) {
  const action = resolve(event);
  if (!action)
    return;
  event.preventDefault();
  lastAction.value = action;
  if (action === 'next')
    index.value = Math.min(index.value + 1, items.length - 1);
  else if (action === 'prev')
    index.value = Math.max(index.value - 1, 0);
  else if (action === 'first')
    index.value = 0;
  else
    index.value = items.length - 1;
}
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4">
      <div class="flex items-center justify-between gap-2">
        <label class="flex cursor-pointer items-center gap-2 text-sm text-fg">
          <input v-model="vimKeys" type="checkbox" class="size-4 cursor-pointer rounded accent-accent">
          <span>Vim bindings (<code class="font-mono text-xs">j</code> / <code class="font-mono text-xs">k</code>)</span>
        </label>
        <span class="demo-badge font-mono">
          {{ vimKeys ? 'j / k' : '↑ / ↓' }}
        </span>
      </div>

      <ul
        tabindex="0"
        role="listbox"
        class="mt-3 flex flex-col gap-0.5 rounded-lg border border-border bg-bg-inset p-1 focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
        aria-label="Folders"
        @keydown="onKeydown"
      >
        <li
          v-for="(item, i) in items"
          :key="item"
          role="option"
          :aria-selected="i === index"
          class="flex cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors"
          :class="i === index
            ? 'bg-accent font-medium text-accent-fg'
            : 'text-fg hover:bg-bg-elevated'"
          @click="index = i"
        >
          <span>{{ item }}</span>
          <span v-if="i === index" class="font-mono text-[11px] opacity-75">active</span>
        </li>
      </ul>

      <div class="mt-3 flex items-center justify-between text-xs text-fg-subtle">
        <span>Click list, then press {{ vimKeys ? 'j / k / Home / End' : '↑ / ↓ / Home / End' }}</span>
        <span class="font-mono text-fg-muted">last: {{ lastAction }}</span>
      </div>
    </div>
  </div>
</template>

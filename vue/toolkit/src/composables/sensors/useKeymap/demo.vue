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
      <label class="flex items-center gap-2 text-sm text-fg-muted">
        <input v-model="vimKeys" type="checkbox">
        Use j / k instead of the arrow keys
      </label>

      <ul
        tabindex="0"
        class="mt-3 rounded-lg border border-border p-1 focus:outline-none focus:ring-2 focus:ring-ring"
        aria-label="Folders"
        @keydown="onKeydown"
      >
        <li
          v-for="(item, i) in items"
          :key="item"
          class="rounded px-2 py-1 text-sm"
          :class="i === index ? 'bg-accent text-fg-on-accent' : ''"
        >
          {{ item }}
        </li>
      </ul>

      <p class="mt-3 font-mono text-xs text-fg-subtle">
        Focus the list and press keys. Last action: {{ lastAction }}
      </p>
    </div>
  </div>
</template>

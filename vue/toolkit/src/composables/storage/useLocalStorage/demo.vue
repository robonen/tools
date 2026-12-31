<script setup lang="ts">
import { useLocalStorage } from './index';

// Persists across reloads and syncs across tabs via the `storage` event.
const username = useLocalStorage('demo:username', 'ada-lovelace');
const fontSize = useLocalStorage('demo:font-size', 16);
const darkMode = useLocalStorage('demo:dark-mode', false);

// Object value — serialized as JSON automatically.
const profile = useLocalStorage('demo:profile', {
  role: 'Engineer',
  team: 'Platform',
});

function reset() {
  // Assigning null removes the key; the ref falls back to its default on next read.
  username.value = null as never;
  fontSize.value = 16;
  darkMode.value = false;
  profile.value = { role: 'Engineer', team: 'Platform' };
}
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="flex items-center justify-between">
      <span class="demo-label">Persisted settings</span>
      <span class="demo-badge">
        localStorage
      </span>
    </div>

    <div class="demo-card flex flex-col gap-4 p-4">
      <label class="flex flex-col gap-1.5">
        <span class="demo-label">Username</span>
        <input
          v-model="username"
          type="text"
          placeholder="your handle"
          class="demo-input"
        >
      </label>

      <label class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <span class="demo-label">Preview font size</span>
          <span class="font-mono text-xs tabular-nums text-fg-muted">{{ fontSize }}px</span>
        </div>
        <input
          v-model.number="fontSize"
          type="range"
          min="12"
          max="24"
          step="1"
          class="w-full cursor-pointer accent-accent"
        >
      </label>

      <button
        type="button"
        role="switch"
        :aria-checked="darkMode"
        class="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 text-sm font-medium text-fg transition hover:border-border-strong"
        @click="darkMode = !darkMode"
      >
        <span>Dark mode preference</span>
        <span
          class="relative h-5 w-9 shrink-0 rounded-full border transition"
          :class="darkMode ? 'border-transparent bg-accent' : 'border-border-strong bg-bg-elevated'"
        >
          <span
            class="absolute top-0.5 size-3.5 rounded-full shadow-xs transition-all"
            :class="darkMode ? 'left-4.5 bg-accent-fg' : 'left-0.5 bg-fg-muted dark:bg-fg'"
          />
        </span>
      </button>
    </div>

    <div class="demo-card flex flex-col gap-2.5 p-3.5">
      <div class="flex items-center justify-between">
        <span class="demo-label">Live preview</span>
        <span class="font-mono text-[11px] text-fg-subtle">{{ profile.role }} · {{ profile.team }}</span>
      </div>
      <p
        class="truncate rounded-lg border border-border bg-bg-inset px-3 py-2 font-medium transition-all"
        :class="darkMode ? 'bg-accent text-accent-fg' : 'text-fg'"
        :style="{ fontSize: `${fontSize}px` }"
      >
        @{{ username || 'anonymous' }}
      </p>
      <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-fg-muted">
        <div class="truncate rounded border border-border bg-bg-inset px-2 py-1">
          demo:font-size = {{ fontSize }}
        </div>
        <div class="truncate rounded border border-border bg-bg-inset px-2 py-1">
          demo:dark-mode = {{ darkMode }}
        </div>
      </div>
    </div>

    <div class="flex items-center justify-between gap-3">
      <p class="text-xs text-fg-subtle">
        Reload or open a second tab to see cross-tab sync.
      </p>
      <button
        type="button"
        class="demo-btn shrink-0"
        @click="reset"
      >
        Reset
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onScopeDispose, ref } from 'vue';
import { useFavicon } from './index';

interface Preset {
  label: string;
  href: string;
  emoji: string;
}

// Tiny inline SVG data-URIs so the demo needs no network/assets.
function emojiFavicon(emoji: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">${emoji}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const presets: Preset[] = [
  { label: 'Rocket', emoji: '🚀', href: emojiFavicon('🚀') },
  { label: 'Fire', emoji: '🔥', href: emojiFavicon('🔥') },
  { label: 'Spark', emoji: '⚡', href: emojiFavicon('⚡') },
  { label: 'Star', emoji: '⭐', href: emojiFavicon('⭐') },
];

const initialHref = typeof document !== 'undefined'
  ? document.head.querySelector<HTMLLinkElement>('link[rel*="icon"]')?.href ?? null
  : null;

// Start with `null` so mounting the docs page doesn't overwrite the site icon
// until the user explicitly picks a preset.
const favicon = useFavicon(null);
const active = ref<string | null>(null);

function select(preset: Preset) {
  active.value = preset.label;
  favicon.value = preset.href;
}

function restore() {
  active.value = null;
  if (initialHref)
    favicon.value = initialHref;
}

onScopeDispose(() => {
  if (active.value && initialHref)
    favicon.value = initialHref;
});
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4">
      <div class="flex items-center gap-2 rounded-lg border border-border bg-bg-inset px-3 py-2">
        <div class="flex gap-1.5">
          <span class="size-2.5 rounded-full bg-fg-subtle/35" />
          <span class="size-2.5 rounded-full bg-fg-subtle/35" />
          <span class="size-2.5 rounded-full bg-fg-subtle/35" />
        </div>
        <div class="ml-2 flex flex-1 items-center gap-2 rounded-md border border-border bg-bg-elevated px-2.5 py-1">
          <span class="text-sm leading-none">{{ presets.find(p => p.label === active)?.emoji ?? '◈' }}</span>
          <span class="truncate text-xs font-medium text-fg">@robonen/vue</span>
        </div>
      </div>
      <p class="mt-2.5 text-center text-xs text-fg-subtle">
        {{ active ? 'Browser tab favicon updated live.' : 'Pick an icon below to update the real browser tab.' }}
      </p>
    </div>

    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <span class="demo-label">Choose a favicon</span>
        <button
          v-if="active && initialHref"
          type="button"
          class="cursor-pointer font-mono text-xs text-fg-muted underline-offset-2 hover:text-fg hover:underline"
          @click="restore"
        >
          restore default
        </button>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="preset in presets"
          :key="preset.label"
          type="button"
          :class="active === preset.label ? 'demo-btn-primary' : 'demo-btn'"
          @click="select(preset)"
        >
          <span class="text-base leading-none">{{ preset.emoji }}</span>
          {{ preset.label }}
        </button>
      </div>
    </div>

    <div class="rounded-lg border border-border bg-bg-inset p-3 font-mono text-xs text-fg">
      favicon.value = {{ active ? `"data:image/svg+xml,… (${active})"` : 'null (default)' }}
    </div>
  </div>
</template>

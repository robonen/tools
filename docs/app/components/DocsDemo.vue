<script setup lang="ts">
import type { Component } from 'vue';
import { demoSources } from '#docs/demo-sources';

const props = defineProps<{
  component: Component;
  /** Key into the lazy demo-source map (`${pkg}/${slug}`). */
  sourceKey: string;
}>();

const showSource = ref(false);
const source = ref('');
const demoKey = ref(0);
const dir = ref<'ltr' | 'rtl'>('ltr');
const copied = ref(false);
const resetting = ref(false);

let copyTimer: ReturnType<typeof setTimeout> | undefined;
let resetTimer: ReturnType<typeof setTimeout> | undefined;

const { highlighted, highlightReactive } = useShiki();

async function ensureSource(): Promise<string> {
  if (!source.value)
    source.value = (await demoSources[props.sourceKey]?.()) ?? '';
  return source.value;
}

// Reset state when navigating between demos without unmounting DocsDemo.
watch(() => props.sourceKey, () => {
  showSource.value = false;
  source.value = '';
  highlighted.value = '';
  dir.value = 'ltr';
  demoKey.value = 0;
  copied.value = false;
});

// Fetch the raw demo source only when the user first opens it, then highlight.
watch(showSource, async (show) => {
  if (!show) return;
  const raw = await ensureSource();
  if (raw && !highlighted.value)
    await highlightReactive(raw, 'vue');
});

function resetDemo() {
  demoKey.value++;
  resetting.value = true;
  clearTimeout(resetTimer);
  resetTimer = setTimeout(() => {
    resetting.value = false;
  }, 320);
}

function toggleDir() {
  dir.value = dir.value === 'ltr' ? 'rtl' : 'ltr';
}

async function copySource() {
  const raw = await ensureSource();
  if (!raw) return;
  try {
    await navigator.clipboard.writeText(raw);
    copied.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copied.value = false;
    }, 1600);
  }
  catch { /* clipboard unavailable */ }
}

onUnmounted(() => {
  clearTimeout(copyTimer);
  clearTimeout(resetTimer);
});
</script>

<template>
  <div class="rounded-xl border border-border bg-bg-elevated shadow-(--shadow-card)">
    <!-- Live demo stage — overflow-visible so non-teleported popovers/shadows aren't clipped. -->
    <div
      :dir="dir"
      class="demo-stage rounded-t-xl p-5 sm:p-8 flex items-center justify-center min-h-40 relative"
    >
      <ClientOnly>
        <component :is="component" :key="`${sourceKey}-${demoKey}`" />
        <template #fallback>
          <div class="flex items-center gap-2 text-sm text-fg-subtle">
            <svg class="animate-spin" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12a9 9 0 1 1-6.219-8.56" />
            </svg>
            Loading demo…
          </div>
        </template>
      </ClientOnly>
    </div>

    <!-- Action toolbar -->
    <div
      class="flex items-center justify-between gap-2 px-2 py-1.5 border-t border-border bg-bg-elevated"
      :class="showSource ? '' : 'rounded-b-xl'"
    >
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer active:scale-[0.97]"
        @click="showSource = !showSource"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
        </svg>
        {{ showSource ? 'Hide source' : 'View source' }}
        <svg
          xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
          class="transition-transform duration-150" :class="showSource ? 'rotate-180' : ''"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      <div class="flex items-center gap-1">
        <button
          type="button"
          :aria-pressed="dir === 'rtl'"
          title="Toggle text direction (LTR / RTL)"
          :class="[
            'inline-flex items-center px-2 py-1 rounded-md font-mono text-[11px] uppercase transition-colors cursor-pointer active:scale-[0.97]',
            dir === 'rtl'
              ? 'bg-accent-subtle text-accent-text font-medium'
              : 'text-fg-subtle hover:text-fg hover:bg-bg-inset',
          ]"
          @click="toggleDir"
        >
          {{ dir }}
        </button>

        <button
          type="button"
          title="Reset demo state"
          class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-fg-subtle hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer active:scale-[0.97]"
          @click="resetDemo"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            :class="resetting ? 'transition-transform duration-300 -rotate-180' : ''"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
          </svg>
          <span class="hidden sm:inline">Reset</span>
        </button>

        <button
          type="button"
          title="Copy demo source code"
          class="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-fg-subtle hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer active:scale-[0.97]"
          @click="copySource"
        >
          <svg v-if="!copied" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
          </svg>
          <svg v-else xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-accent-text">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          <span class="hidden sm:inline">{{ copied ? 'Copied' : 'Copy' }}</span>
        </button>
      </div>
    </div>

    <!-- Source code drawer -->
    <div v-if="showSource" class="border-t border-border bg-bg-subtle rounded-b-xl overflow-hidden">
      <div class="overflow-x-auto max-h-128 text-[13px] leading-relaxed [&_pre]:p-4 [&_pre]:m-0 [&_pre]:bg-transparent!" v-html="highlighted" />
    </div>
  </div>
</template>

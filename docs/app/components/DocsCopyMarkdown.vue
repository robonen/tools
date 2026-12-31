<script setup lang="ts">
const props = defineProps<{
  /** Server route returning raw Markdown, e.g. `/md/primitives/dialog`. */
  markdownUrl?: string;
  /** Optional inline Markdown used directly when no server route is needed. */
  rawMarkdown?: string;
}>();

const copied = ref(false);
const loading = ref(false);
const menuOpen = ref(false);
const rootRef = ref<HTMLElement | null>(null);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

async function copyMarkdown() {
  if (loading.value) return;
  loading.value = true;
  try {
    let text = props.rawMarkdown ?? '';
    if (!text && props.markdownUrl) {
      const res = await fetch(props.markdownUrl);
      if (res.ok) text = await res.text();
    }
    if (!text) return;
    await navigator.clipboard.writeText(text);
    copied.value = true;
    menuOpen.value = false;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copied.value = false;
    }, 1800);
  }
  catch { /* clipboard or fetch unavailable */ }
  finally {
    loading.value = false;
  }
}

function onDocClick(e: MouseEvent) {
  if (menuOpen.value && rootRef.value && !rootRef.value.contains(e.target as Node))
    menuOpen.value = false;
}

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menuOpen.value)
    menuOpen.value = false;
}

onMounted(() => {
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKeydown);
});
onUnmounted(() => {
  clearTimeout(copyTimer);
  document.removeEventListener('click', onDocClick);
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div ref="rootRef" class="relative inline-flex shrink-0">
    <div class="inline-flex items-stretch rounded-lg border border-border bg-bg-elevated overflow-hidden shadow-2xs">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-2.5 h-8 text-xs font-medium text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer active:scale-[0.97]"
        aria-label="Copy this page as Markdown"
        @click="copyMarkdown"
      >
        <svg v-if="!copied" xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-accent-text">
          <path d="M20 6 9 17l-5-5" />
        </svg>
        <span>{{ copied ? 'Copied Markdown' : loading ? 'Copying…' : 'Copy as Markdown' }}</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center justify-center w-7 h-8 border-l border-border text-fg-subtle hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer"
        aria-label="More AI actions"
        :aria-expanded="menuOpen"
        aria-haspopup="menu"
        @click="menuOpen = !menuOpen"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" :class="['transition-transform duration-150', menuOpen ? 'rotate-180' : '']">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>
    </div>

    <Transition
      enter-active-class="transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]"
      enter-from-class="opacity-0 scale-95"
      enter-to-class="opacity-100 scale-100"
      leave-active-class="transition-[opacity,transform] duration-100 ease-out"
      leave-from-class="opacity-100 scale-100"
      leave-to-class="opacity-0 scale-95"
    >
      <div
        v-if="menuOpen"
        role="menu"
        class="absolute right-0 top-full mt-1.5 z-40 w-52 origin-top-right rounded-xl border border-border-strong bg-bg-elevated p-1 shadow-xl"
      >
        <button
          type="button"
          role="menuitem"
          class="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer text-left"
          @click="copyMarkdown"
        >
          <span class="font-mono text-accent-text">md</span>
          Copy page as Markdown
        </button>
        <a
          v-if="markdownUrl"
          :href="markdownUrl"
          target="_blank"
          rel="noopener noreferrer"
          role="menuitem"
          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors"
          @click="menuOpen = false"
        >
          <span>View raw Markdown</span>
          <span class="font-mono text-[10px] text-fg-subtle">↗</span>
        </a>
        <a
          href="/llms.txt"
          target="_blank"
          rel="noopener noreferrer"
          role="menuitem"
          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors"
          @click="menuOpen = false"
        >
          <span class="font-mono">llms.txt</span>
          <span class="font-mono text-[10px] text-fg-subtle">↗</span>
        </a>
        <div class="my-1 border-t border-border" />
        <NuxtLink
          to="/get-started/mcp"
          role="menuitem"
          class="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-fg-muted hover:text-accent-text hover:bg-bg-inset transition-colors"
          @click="menuOpen = false"
        >
          <span>Connect MCP Server</span>
          <span class="font-mono text-[10px]">→</span>
        </NuxtLink>
      </div>
    </Transition>
  </div>
</template>

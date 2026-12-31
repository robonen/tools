<script setup lang="ts">
const { search, getPackages } = useDocs();

const isOpen = ref(false);
const query = ref('');
const selectedPkg = ref<string>('');
const activeIndex = ref(0);
const listRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);

const packages = computed(() =>
  getPackages().filter(p => p.kind === 'components' || p.kind === 'api'));

const results = computed(() => search(query.value, selectedPkg.value || undefined).slice(0, 30));

const quickLinks = [
  { to: '/get-started/mcp', label: 'MCP Server', hint: 'AI clients + playground' },
  { to: '/primitives/carousel', label: 'Carousel', hint: '10k virtualized slides' },
  { to: '/primitives/agent-bridge', label: 'Agent Bridge', hint: 'AI UI automation' },
  { to: '/writekit/playground', label: 'Writekit Editor', hint: 'CRDT rich-text blocks' },
  { to: '/verify/verify-machine', label: 'verifyMachine', hint: 'Formal model-checker' },
  { to: '/vue/use-form', label: 'useForm', hint: 'Standard Schema forms' },
];

watch([results, selectedPkg], () => {
  activeIndex.value = 0;
});

watch(activeIndex, (idx) => {
  nextTick(() => {
    const el = listRef.value?.querySelector<HTMLElement>(`[data-result-index="${idx}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  });
});

function open() {
  isOpen.value = true;
  nextTick(() => inputRef.value?.focus());
}

function close() {
  isOpen.value = false;
  query.value = '';
  selectedPkg.value = '';
}

const router = useRouter();
function goTo(targetPath?: string) {
  const r = results.value[activeIndex.value];
  const target = targetPath || r?.to || '';
  if (target) {
    router.push(target);
    close();
  }
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function onKeydown(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (isOpen.value) close();
    else open();
    return;
  }

  if (!isOpen.value && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isEditableTarget(e.target)) {
    e.preventDefault();
    open();
    return;
  }

  if (!isOpen.value) return;

  if (e.key === 'Escape') {
    close();
  }
  else if (e.key === 'ArrowDown' && results.value.length > 0) {
    e.preventDefault();
    activeIndex.value = (activeIndex.value + 1) % results.value.length;
  }
  else if (e.key === 'ArrowUp' && results.value.length > 0) {
    e.preventDefault();
    activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length;
  }
  else if (e.key === 'Enter') {
    e.preventDefault();
    goTo();
  }
}

onMounted(() => globalThis.addEventListener('keydown', onKeydown));
onUnmounted(() => globalThis.removeEventListener('keydown', onKeydown));
</script>

<template>
  <div>
    <button
      type="button"
      class="flex items-center gap-2 px-2.5 h-9 text-sm text-fg-subtle bg-bg-subtle border border-border rounded-lg hover:border-border-strong hover:text-fg-muted transition-[border-color,color,transform] duration-150 w-9 sm:w-56 justify-center sm:justify-start cursor-pointer active:scale-[0.98]"
      aria-label="Search documentation"
      @click="open"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0">
        <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
      </svg>
      <span class="hidden sm:inline flex-1 text-left text-[13px]">Search docs…</span>
      <kbd class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-bg-elevated border border-border rounded text-fg-subtle">/</kbd>
    </button>

    <Teleport to="body">
      <!-- Keyboard-invoked command palette opens crisply with zero sluggish delay -->
      <div
        v-if="isOpen"
        class="fixed inset-0 z-100 overscroll-contain"
        role="dialog"
        aria-modal="true"
        aria-label="Search documentation"
      >
        <div class="fixed inset-0 bg-black/50 backdrop-blur-xs overflow-hidden overscroll-contain" @click="close" />

        <div class="fixed inset-x-0 top-[9vh] mx-auto max-w-2xl px-4">
          <div class="bg-bg-elevated rounded-2xl border border-border-strong shadow-2xl overflow-hidden overscroll-contain">
            <div class="flex items-center px-4 border-b border-border">
              <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-fg-subtle shrink-0">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
              </svg>
              <input
                ref="inputRef"
                v-model="query"
                data-search-input
                type="text"
                placeholder="Search components, parts (DialogRoot), composables, synonyms (modal, hotkey)…"
                class="w-full py-3.5 px-3 bg-transparent text-fg placeholder:text-fg-subtle focus:outline-none text-[14px]"
              >
              <button
                v-if="query"
                type="button"
                aria-label="Clear query"
                class="mr-2 px-1.5 py-0.5 text-xs font-mono text-fg-subtle hover:text-fg cursor-pointer"
                @click="query = ''"
              >
                ×
              </button>
              <kbd class="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono bg-bg-inset border border-border rounded text-fg-subtle">ESC</kbd>
            </div>

            <!-- Package filter pills -->
            <div class="flex items-center gap-1.5 px-3 py-2 border-b border-border bg-bg-subtle/70 overflow-x-auto">
              <button
                type="button"
                :class="[
                  'shrink-0 px-2.5 py-0.5 rounded-full font-mono text-[11px] transition-colors cursor-pointer',
                  selectedPkg === ''
                    ? 'bg-accent text-accent-fg font-medium'
                    : 'text-fg-muted hover:text-fg hover:bg-bg-inset',
                ]"
                @click="selectedPkg = ''"
              >
                all
              </button>
              <button
                v-for="p in packages"
                :key="p.slug"
                type="button"
                :class="[
                  'shrink-0 px-2.5 py-0.5 rounded-full font-mono text-[11px] transition-colors cursor-pointer',
                  selectedPkg === p.slug
                    ? 'bg-accent text-accent-fg font-medium'
                    : 'text-fg-muted hover:text-fg hover:bg-bg-inset',
                ]"
                @click="selectedPkg = selectedPkg === p.slug ? '' : p.slug"
              >
                {{ p.slug }}
              </button>
            </div>

            <div ref="listRef" class="max-h-[56vh] overflow-y-auto p-2 overscroll-contain">
              <div v-if="query && results.length === 0" class="py-12 text-center font-mono text-sm text-fg-subtle">
                // no matches for "{{ query }}"
              </div>

              <ul v-else-if="results.length > 0" class="space-y-0.5">
                <li v-for="(r, i) in results" :key="`${r.to}-${i}`" :data-result-index="i">
                  <NuxtLink
                    :to="r.to"
                    :class="[
                      'flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors',
                      i === activeIndex ? 'bg-accent-subtle' : 'hover:bg-bg-inset/60',
                    ]"
                    @click="close"
                    @mouseenter="activeIndex = i"
                  >
                    <DocsBadge :kind="r.badge" size="sm" />
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-sm font-medium text-fg truncate">{{ r.name }}</span>
                        <span v-if="r.matchedVia" class="font-mono text-[10px] px-1.5 py-0.25 rounded bg-bg-inset border border-border text-fg-muted shrink-0">
                          via {{ r.matchedVia }}
                        </span>
                        <span v-if="r.vapor" class="font-mono text-[10px] px-1.5 py-0.25 rounded bg-bg-inset border border-border text-fg-muted shrink-0">
                          vapor
                        </span>
                        <span v-if="r.category" class="font-mono text-[10px] text-fg-subtle shrink-0">{{ r.category.toLowerCase() }}</span>
                      </div>
                      <div class="text-xs text-fg-subtle truncate">{{ r.pkg ? `${r.pkg.name} · ` : '' }}{{ r.description }}</div>
                    </div>
                    <span v-if="i === activeIndex" class="font-mono text-xs text-accent-text shrink-0">↵</span>
                  </NuxtLink>
                </li>
              </ul>

              <!-- Empty state: quick jumps -->
              <div v-else class="p-2">
                <div class="comment-label px-2 mb-1.5">quick jump</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <NuxtLink
                    v-for="item in quickLinks"
                    :key="item.to"
                    :to="item.to"
                    class="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border border-border bg-bg-subtle/70 hover:border-border-strong hover:bg-bg-inset transition-colors"
                    @click="close"
                  >
                    <span class="font-mono text-xs font-medium text-fg">{{ item.label }}</span>
                    <span class="text-[11px] text-fg-subtle truncate">{{ item.hint }}</span>
                  </NuxtLink>
                </div>
              </div>
            </div>

            <!-- Keyboard hints footer -->
            <div class="flex items-center justify-between px-4 py-2 border-t border-border bg-bg-subtle/70 font-mono text-[11px] text-fg-subtle">
              <div class="flex items-center gap-3">
                <span><kbd class="px-1 py-0.5 rounded bg-bg-elevated border border-border text-[10px]">↑↓</kbd> navigate</span>
                <span><kbd class="px-1 py-0.5 rounded bg-bg-elevated border border-border text-[10px]">↵</kbd> open</span>
                <span><kbd class="px-1 py-0.5 rounded bg-bg-elevated border border-border text-[10px]">⌘K</kbd> toggle</span>
              </div>
              <span v-if="query" class="tabular-nums">{{ results.length }} shown</span>
              <span v-else class="hidden sm:inline">synonym &amp; part-aware search</span>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

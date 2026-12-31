<script setup lang="ts">
const pm = ref<'pnpm' | 'npm' | 'bun'>('pnpm');
const buildLayer = ref<'vapor' | 'vdom'>('vapor');
const copied = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;

const installCmd = computed(() => {
  const pkg = buildLayer.value === 'vapor' ? '@robonen/primitives' : '@robonen/vue';
  if (pm.value === 'pnpm') return `pnpm add ${pkg}`;
  if (pm.value === 'bun') return `bun add ${pkg}`;
  return `npm install ${pkg}`;
});

async function copyInstall() {
  try {
    await navigator.clipboard.writeText(installCmd.value);
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 1500);
  }
  catch { /* clipboard unavailable */ }
}

onUnmounted(() => clearTimeout(timer));
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 sm:px-6 pb-24">
    <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
      <h2 class="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-fg">
        What's inside
      </h2>
      <p class="text-xs sm:text-[13px] text-fg-subtle max-w-xs sm:text-right leading-relaxed">
        Interactive previews, typed source, and zero-lock-in building blocks across 13 packages.
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-4">
      <!-- Card 1 (5 cols): 91 UI primitives — fanned perspective deck -->
      <NuxtLink
        to="/primitives"
        class="bento-card group lg:col-span-5 md:col-span-6 rounded-2xl border border-border p-5 flex flex-col justify-between overflow-hidden min-h-66"
      >
        <div class="relative h-38 flex items-end justify-center overflow-hidden pb-1">
          <div
            v-for="(angle, idx) in [-16, -8, 0, 8, 16]"
            :key="idx"
            class="absolute bottom-2 w-24 h-30 rounded-xl border border-border-strong bg-bg-subtle/90 backdrop-blur-xs transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] origin-bottom"
            :style="{
              transform: `translateX(${(idx - 2) * 26}px) rotate(${angle}deg)`,
              zIndex: idx === 2 ? 10 : 5 - Math.abs(idx - 2),
              opacity: idx === 2 ? 1 : 0.65,
            }"
          >
            <div class="p-2.5 space-y-1.5">
              <div class="w-8 h-1.5 rounded-full bg-fg/25" />
              <div class="w-14 h-1 rounded-full bg-fg/12" />
              <div v-if="idx === 2" class="pt-3 flex items-center gap-1">
                <span class="w-5 h-2.5 rounded-full bg-fg/80 block" />
                <span class="w-8 h-1 rounded-full bg-fg/20 block" />
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">91 UI primitives</h3>
            <p class="mt-0.5 text-xs text-fg-muted">Dialogs, virtualized carousels, color pickers &amp; trees.</p>
          </div>
          <span class="text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all text-sm" aria-hidden="true">→</span>
        </div>
      </NuxtLink>

      <!-- Card 2 (3 cols): Writekit CRDT editor — floating keycap dock -->
      <NuxtLink
        to="/writekit/playground"
        class="bento-card group lg:col-span-3 md:col-span-3 rounded-2xl border border-border p-5 flex flex-col justify-between overflow-hidden min-h-66"
      >
        <div class="h-38 flex items-center justify-center">
          <div class="inline-flex items-center gap-1.5 p-2 rounded-2xl border border-border bg-bg-subtle">
            <span
              v-for="glyph in ['B', 'I', '/', '⌘', '⋮⋮']"
              :key="glyph"
              class="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-border-strong bg-bg-elevated font-mono text-xs font-semibold text-fg-muted group-hover:text-fg transition-colors"
            >
              {{ glyph }}
            </span>
          </div>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">Writekit editor</h3>
            <p class="mt-0.5 text-xs text-fg-muted">Single-DOM block editor with native CRDT.</p>
          </div>
          <span class="text-fg-subtle group-hover:text-fg transition-colors text-sm" aria-hidden="true">↗</span>
        </div>
      </NuxtLink>

      <!-- Card 3 (4 cols): 374 Composables — layered category stack -->
      <NuxtLink
        to="/vue"
        class="bento-card group lg:col-span-4 md:col-span-3 rounded-2xl border border-border p-5 flex flex-col justify-between overflow-hidden min-h-66"
      >
        <div class="relative h-38 flex flex-col items-center justify-center gap-1.5 overflow-hidden">
          <div class="w-56 flex items-center gap-2 px-3 py-2 rounded-xl border border-border/60 bg-bg-subtle/40 text-[11px] text-fg-subtle opacity-55">
            <span class="font-mono">◇</span>
            <span>Sensors &amp; Browser</span>
          </div>
          <div class="w-60 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-border-strong bg-bg-inset text-xs font-medium text-fg shadow-xs">
            <span class="flex items-center gap-2">
              <span class="font-mono text-fg-muted">fn</span>
              <span>Reactivity &amp; Forms</span>
            </span>
            <span class="font-mono text-[10px] text-fg-subtle">374</span>
          </div>
          <div class="w-56 flex items-center gap-2 px-3 py-2 rounded-xl border border-border/60 bg-bg-subtle/40 text-[11px] text-fg-subtle opacity-55">
            <span class="font-mono">⇄</span>
            <span>Virtual List &amp; Keymaps</span>
          </div>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">Organized composables</h3>
            <p class="mt-0.5 text-xs text-fg-muted">Browse by category or search by synonym.</p>
          </div>
          <span class="text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all text-sm" aria-hidden="true">→</span>
        </div>
      </NuxtLink>

      <!-- Card 4 (4 cols): Vue 3.6 Vapor + TypeScript interactive PM card -->
      <div class="bento-card lg:col-span-4 md:col-span-6 rounded-2xl border border-border p-5 flex flex-col justify-between min-h-62">
        <div class="h-34 flex flex-col justify-center gap-2">
          <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl border border-border bg-bg-subtle text-xs">
            <button
              type="button"
              :class="[
                'py-1.5 rounded-lg font-medium transition-colors cursor-pointer',
                buildLayer === 'vapor' ? 'bg-bg-inset text-fg border border-border-strong' : 'text-fg-muted hover:text-fg',
              ]"
              @click="buildLayer = 'vapor'"
            >
              Vapor 3.6
            </button>
            <button
              type="button"
              :class="[
                'py-1.5 rounded-lg font-medium transition-colors cursor-pointer',
                buildLayer === 'vdom' ? 'bg-bg-inset text-fg border border-border-strong' : 'text-fg-muted hover:text-fg',
              ]"
              @click="buildLayer = 'vdom'"
            >
              Composables
            </button>
          </div>

          <div class="grid grid-cols-3 gap-1 p-1 rounded-xl border border-border bg-bg-subtle font-mono text-[11px]">
            <button
              v-for="mgr in (['pnpm', 'npm', 'bun'] as const)"
              :key="mgr"
              type="button"
              :class="[
                'py-1 rounded-lg transition-colors cursor-pointer',
                pm === mgr ? 'bg-bg-inset text-fg font-medium' : 'text-fg-subtle hover:text-fg',
              ]"
              @click="pm = mgr"
            >
              {{ mgr }}
            </button>
          </div>

          <button
            type="button"
            class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-bg-subtle hover:border-border-strong font-mono text-[11.5px] text-fg-muted hover:text-fg transition-colors cursor-pointer"
            title="Copy command"
            @click="copyInstall"
          >
            <span class="truncate">{{ installCmd }}</span>
            <span class="text-[10px] text-fg-subtle shrink-0">{{ copied ? 'Copied' : '⧉' }}</span>
          </button>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">Vue 3 &amp; Vapor + TypeScript</h3>
            <p class="mt-0.5 text-xs text-fg-muted">Dual VDOM and Vapor builds with L2 hooks.</p>
          </div>
          <NuxtLink to="/primitives" class="text-fg-subtle hover:text-fg transition-colors text-sm" aria-label="Browse primitives">→</NuxtLink>
        </div>
      </div>

      <!-- Card 5 (5 cols): Use your coding agent — Bezier wiring graph -->
      <NuxtLink
        to="/get-started/mcp"
        class="bento-card group lg:col-span-5 md:col-span-4 rounded-2xl border border-border p-5 flex flex-col justify-between overflow-hidden min-h-62"
      >
        <div class="h-34 flex items-center justify-center">
          <div class="w-full max-w-82 flex items-center justify-between gap-2">
            <!-- Source hub -->
            <div class="w-12 h-12 rounded-xl border border-border-strong bg-bg-inset flex items-center justify-center shrink-0 shadow-xs">
              <svg width="18" height="18" viewBox="0 0 16 16" fill="none" class="text-fg">
                <path d="M3 3.5h4.2L13 12.5H8.8L3 3.5Z" fill="currentColor" />
                <path d="M9.6 3.5H13v4.2L9.6 3.5Z" fill="currentColor" fill-opacity="0.45" />
              </svg>
            </div>

            <!-- Bezier connector wires -->
            <svg class="flex-1 h-26 text-border-strong overflow-visible" viewBox="0 0 100 96" fill="none" aria-hidden="true">
              <path d="M 0 48 C 44 48, 52 14, 100 14" stroke="currentColor" stroke-width="1.2" />
              <path d="M 0 48 L 100 48" stroke="currentColor" stroke-width="1.2" />
              <path d="M 0 48 C 44 48, 52 82, 100 82" stroke="currentColor" stroke-width="1.2" />
            </svg>

            <!-- Client nodes -->
            <div class="space-y-1.5 shrink-0">
              <div class="flex items-center gap-2 px-2.5 py-1 rounded-lg border border-border bg-bg-subtle text-[11px] font-medium text-fg">
                <span class="w-2 h-2 rounded-full bg-amber-400/90" />
                Claude Code
              </div>
              <div class="flex items-center gap-2 px-2.5 py-1 rounded-lg border border-border bg-bg-subtle text-[11px] font-medium text-fg">
                <span class="w-2 h-2 rounded-full bg-sky-400/90" />
                Antigravity
              </div>
              <div class="flex items-center gap-2 px-2.5 py-1 rounded-lg border border-border bg-bg-subtle text-[11px] font-medium text-fg">
                <span class="w-2 h-2 rounded-full bg-emerald-400/90" />
                Cursor &amp; Codex
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">Use your coding agent</h3>
            <p class="mt-0.5 text-xs text-fg-muted">Connect to <code class="font-mono">POST /mcp</code> or fetch <code class="font-mono">/llms.txt</code>.</p>
          </div>
          <span class="text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all text-sm" aria-hidden="true">→</span>
        </div>
      </NuxtLink>

      <!-- Card 6 (3 cols): Formal verification & API scale — glowing horizon figure -->
      <NuxtLink
        to="/verify"
        class="bento-card group lg:col-span-3 md:col-span-2 rounded-2xl border border-border p-5 flex flex-col justify-between overflow-hidden min-h-62"
      >
        <div class="relative h-34 flex flex-col items-center justify-center overflow-hidden">
          <span class="text-[10.5px] font-mono text-fg-subtle mb-1">☆ Documented APIs</span>
          <span class="text-4xl font-bold tracking-tight tabular-nums text-fg">970</span>
          <!-- Horizon arc -->
          <svg class="w-48 h-8 mt-2 text-fg/35" viewBox="0 0 200 32" fill="none" aria-hidden="true">
            <path d="M 8 28 Q 100 -4 192 28" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </div>

        <div class="flex items-end justify-between gap-3 pt-3">
          <div>
            <h3 class="text-sm font-semibold text-fg">Formal verifier</h3>
            <p class="mt-0.5 text-xs text-fg-muted">State-machine &amp; ARIA laws.</p>
          </div>
          <span class="text-fg-subtle group-hover:text-fg group-hover:translate-x-0.5 transition-all text-sm" aria-hidden="true">→</span>
        </div>
      </NuxtLink>
    </div>
  </section>
</template>

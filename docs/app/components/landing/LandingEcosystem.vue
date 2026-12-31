<script setup lang="ts">
import type { PackageGroup, PackageMeta } from '../../../modules/extractor/types';

const { getGroupedPackages, getPackages, countEntries } = useDocs();
const groups = getGroupedPackages();
const allPackages = getPackages();

const activeGroup = ref<'all' | PackageGroup>('all');

const orderedPackages = computed<PackageMeta[]>(() => {
  const flat = groups.flatMap(g => g.packages);
  const primIdx = flat.findIndex(p => p.slug === 'primitives');
  if (primIdx > 0) {
    const [prim] = flat.splice(primIdx, 1);
    flat.unshift(prim!);
  }
  return flat;
});

const visiblePackages = computed<PackageMeta[]>(() => {
  if (activeGroup.value === 'all') return orderedPackages.value;
  return orderedPackages.value.filter(p => p.group === activeGroup.value);
});

const shortTaglines: Record<string, string> = {
  primitives: 'Unstyled UI · VDOM & Vapor',
  vue: 'Reactive composables & sensors',
  writekit: 'Headless CRDT block editor',
  verify: 'State-machine & ARIA verifier',
  stdlib: 'Zero-dep TypeScript utilities',
  platform: 'DOM, focus, RAF & Intl',
  crdt: 'RGA text & Peritext marks',
  fetch: 'Typed fetch with retries',
  encoding: 'Base64, hex & binary codecs',
  eslint: 'ESLint flat config presets',
  tsconfig: 'Strict TypeScript base configs',
  tsdown: 'Dual ESM/CJS bundler presets',
  renovate: 'Dependency update preset',
};
</script>

<template>
  <section class="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
      <h2 class="text-2xl sm:text-3xl font-semibold tracking-[-0.03em] text-fg">
        All packages
      </h2>

      <div class="inline-flex items-center p-1 rounded-full border border-border bg-bg-subtle self-start sm:self-auto" role="tablist" aria-label="Filter package group">
        <button
          type="button"
          role="tab"
          :aria-selected="activeGroup === 'all'"
          :class="[
            'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
            activeGroup === 'all' ? 'bg-bg-elevated text-fg shadow-2xs' : 'text-fg-muted hover:text-fg',
          ]"
          @click="activeGroup = 'all'"
        >
          All ({{ allPackages.length }})
        </button>
        <button
          v-for="grp in groups"
          :key="grp.group"
          type="button"
          role="tab"
          :aria-selected="activeGroup === grp.group"
          :class="[
            'px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer',
            activeGroup === grp.group ? 'bg-bg-elevated text-fg shadow-2xs' : 'text-fg-muted hover:text-fg',
          ]"
          @click="activeGroup = grp.group"
        >
          {{ grp.label }}
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
      <NuxtLink
        v-for="pkg in visiblePackages"
        :key="pkg.slug"
        :to="`/${pkg.slug}`"
        class="bento-card group flex flex-col justify-between gap-2 p-4.5 rounded-2xl border border-border"
      >
        <div class="flex items-baseline justify-between gap-2">
          <span class="font-mono text-[13.5px] font-medium text-fg truncate">
            {{ pkg.name }}
          </span>
          <span class="font-mono text-[11px] text-fg-subtle tabular-nums shrink-0 group-hover:text-fg transition-colors">
            {{ countEntries(pkg) }} →
          </span>
        </div>

        <p class="text-xs text-fg-muted truncate">
          {{ (shortTaglines[pkg.slug] ?? pkg.description).replace(/\.$/, '') }}
        </p>
      </NuxtLink>
    </div>

    <!-- Closing sculptural CTA banner -->
    <div class="mt-20 bento-card rounded-3xl border border-border px-6 py-14 sm:py-16 text-center">
      <h2 class="text-2xl sm:text-4xl font-semibold tracking-[-0.035em] text-fg">
        Build something people remember
      </h2>
      <p class="mt-3 mx-auto max-w-md text-sm text-fg-muted leading-relaxed">
        91 headless components, 374 composables, and 13 zero-bloat TypeScript packages — ready for Vue 3 and Vapor
      </p>
      <div class="mt-7 flex flex-wrap items-center justify-center gap-2.5">
        <NuxtLink
          to="/primitives"
          class="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-accent text-accent-fg text-xs sm:text-[13px] font-semibold hover:bg-accent-hover transition-[background-color,transform] duration-150 active:scale-[0.97]"
        >
          Browse primitives
          <span aria-hidden="true">→</span>
        </NuxtLink>
        <a
          href="https://github.com/robonen/tools"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center h-10 px-5 rounded-full border border-border-strong bg-bg-elevated text-xs sm:text-[13px] font-medium text-fg hover:bg-bg-inset transition-[background-color,transform] duration-150 active:scale-[0.97]"
        >
          Star on GitHub
        </a>
      </div>
    </div>
  </section>
</template>

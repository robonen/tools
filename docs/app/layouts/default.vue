<script setup lang="ts">
const { getGroupedPackages, getPackage, getIntro, getDocSections, getComponentGroups, countEntries } = useDocs();
const groups = getGroupedPackages();

const route = useRoute();
const isSidebarOpen = ref(false);

const currentPackageSlug = computed(() => {
  const param = 'package' in route.params ? route.params.package : undefined;
  return typeof param === 'string' ? param : undefined;
});

const currentPackage = computed(() =>
  currentPackageSlug.value ? getPackage(currentPackageSlug.value) : undefined);

const isMcpRoute = computed(() => route.path.startsWith('/get-started/mcp'));

function isActive(pkgSlug: string, slug: string) {
  return route.path === `/${pkgSlug}/${slug}`;
}

// ── Category tree & quick filter ────────────────────────────────────────────
const navRef = ref<HTMLElement | null>(null);
const navQuery = ref('');
const selectedComponentGroup = ref<string>('All');
const openCategories = ref(new Set<string>());
const openComponentGroups = ref(new Set<string>());

function toggleCategory(slug: string) {
  if (openCategories.value.has(slug))
    openCategories.value.delete(slug);
  else
    openCategories.value.add(slug);

  openCategories.value = new Set(openCategories.value);
}

function toggleComponentGroup(name: string) {
  if (openComponentGroups.value.has(name))
    openComponentGroups.value.delete(name);
  else
    openComponentGroups.value.add(name);

  openComponentGroups.value = new Set(openComponentGroups.value);
}

// Auto-open the category/group containing the active page and keep it scrolled in view
watch([currentPackage, () => route.path], () => {
  const pkg = currentPackage.value;
  if (!pkg) return;

  if (pkg.kind === 'api') {
    for (const category of pkg.categories) {
      if (category.items.some(item => isActive(pkg.slug, item.slug)))
        openCategories.value.add(category.slug);
    }
    if (openCategories.value.size === 0 && pkg.categories.length > 0) {
      for (const cat of pkg.categories.slice(0, 2))
        openCategories.value.add(cat.slug);
    }
    openCategories.value = new Set(openCategories.value);
  }
  else if (pkg.kind === 'components') {
    const compGroups = getComponentGroups(pkg);
    let matched = false;
    for (const group of compGroups) {
      if (group.components.some(c => isActive(pkg.slug, c.slug))) {
        openComponentGroups.value.add(group.name);
        matched = true;
      }
    }
    if (!matched && openComponentGroups.value.size === 0) {
      for (const group of compGroups.slice(0, 3))
        openComponentGroups.value.add(group.name);
    }
    openComponentGroups.value = new Set(openComponentGroups.value);
  }

  if (import.meta.client) {
    nextTick(() => {
      navRef.value?.querySelector<HTMLElement>('[data-nav-active="true"]')?.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    });
  }
}, { immediate: true });

watch(currentPackageSlug, () => {
  navQuery.value = '';
  selectedComponentGroup.value = 'All';
});

const allComponentGroups = computed(() => {
  const pkg = currentPackage.value;
  return pkg?.kind === 'components' ? getComponentGroups(pkg) : [];
});

const visibleCategories = computed(() => {
  const pkg = currentPackage.value;
  if (!pkg || pkg.kind !== 'api') return [];

  const query = navQuery.value.trim().toLowerCase();
  if (!query) return pkg.categories;

  return pkg.categories
    .map(category => ({
      ...category,
      items: category.items.filter(item =>
        item.name.toLowerCase().includes(query)
        || category.name.toLowerCase().includes(query)),
    }))
    .filter(category => category.items.length > 0);
});

const visibleComponentGroups = computed(() => {
  const pkg = currentPackage.value;
  if (!pkg || pkg.kind !== 'components') return [];

  const base = selectedComponentGroup.value === 'All'
    ? allComponentGroups.value
    : allComponentGroups.value.filter(g => g.name === selectedComponentGroup.value);

  const query = navQuery.value.trim().toLowerCase();
  if (!query) return base;

  return base
    .map(group => ({
      ...group,
      components: group.components.filter(c =>
        c.name.toLowerCase().includes(query)
        || group.name.toLowerCase().includes(query)
        || c.parts.some(p => p.name.toLowerCase().includes(query))
        || c.composables?.some(fn => fn.name.toLowerCase().includes(query))),
    }))
    .filter(group => group.components.length > 0);
});

function isCategoryOpen(slug: string) {
  return navQuery.value.trim() !== '' || openCategories.value.has(slug);
}

function isComponentGroupOpen(name: string) {
  return navQuery.value.trim() !== '' || selectedComponentGroup.value !== 'All' || openComponentGroups.value.has(name);
}

const shortGroupLabel: Record<string, string> = {
  'Canvas & editors': 'Canvas',
  Disclosure: 'Disclose',
  Navigation: 'Nav',
};

watch(() => route.path, () => {
  isSidebarOpen.value = false;
});
</script>

<template>
  <div class="min-h-screen">
    <DocsHeader show-menu-button @toggle-sidebar="isSidebarOpen = !isSidebarOpen" />

    <div class="mx-auto max-w-360 w-full flex px-4 sm:px-6">
      <!-- Sidebar -->
      <aside
        :class="[
          'fixed inset-y-0 left-0 z-40 w-76 bg-bg border-r border-border pt-14 transform transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] lg:sticky lg:top-14 lg:z-auto lg:h-[calc(100vh-3.5rem)] lg:w-68 lg:shrink-0 lg:translate-x-0 lg:pt-0 lg:border-r lg:border-border/70 lg:bg-transparent',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        ]"
      >
        <nav ref="navRef" aria-label="Documentation" class="h-full overflow-y-auto py-5 px-4 lg:pr-5 lg:pl-0 overscroll-contain">
          <!-- Get Started card -->
          <div class="mb-5 pb-4 border-b border-border/80">
            <div class="px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              Get Started
            </div>
            <ul class="space-y-0.5">
              <li>
                <NuxtLink
                  to="/"
                  class="flex items-center gap-2 py-1.5 px-2 rounded-lg text-[13px] text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 opacity-75">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  Overview
                </NuxtLink>
              </li>
              <li>
                <NuxtLink
                  to="/get-started/mcp"
                  :data-nav-active="isMcpRoute ? 'true' : undefined"
                  :class="[
                    'flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-[13px] transition-colors',
                    isMcpRoute
                      ? 'text-fg font-medium bg-accent-subtle'
                      : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                  ]"
                >
                  <span class="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 opacity-75">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                    </svg>
                    MCP Server
                  </span>
                </NuxtLink>
              </li>
              <li>
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg text-[13px] text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors"
                >
                  <span class="flex items-center gap-2 font-mono text-[12.5px]">
                    <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0 opacity-75">
                      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14 2 14 8 20 8" />
                    </svg>
                    llms.txt
                  </span>
                  <span class="font-mono text-[10px] text-fg-subtle">↗</span>
                </a>
              </li>
            </ul>
          </div>

          <!-- Package groups -->
          <div v-for="grp in groups" :key="grp.group" class="mb-6">
            <div class="px-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">
              {{ grp.label }}
            </div>
            <ul class="space-y-0.5">
              <li v-for="pkg in grp.packages" :key="pkg.slug">
                <NuxtLink
                  :to="`/${pkg.slug}`"
                  :class="[
                    'flex items-center justify-between py-1.5 px-2.5 rounded-lg text-[13px] transition-colors',
                    currentPackageSlug === pkg.slug
                      ? 'text-fg font-semibold bg-bg-inset border border-border'
                      : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70 border border-transparent',
                  ]"
                >
                  <span class="font-mono truncate">{{ pkg.name.replace('@robonen/', '') }}</span>
                  <span class="text-[10px] font-mono text-fg-subtle tabular-nums shrink-0">{{ countEntries(pkg) }}</span>
                </NuxtLink>

                <!-- Expanded tree for the active package -->
                <div v-if="currentPackageSlug === pkg.slug && currentPackage" class="mt-2 mb-3.5 pl-2.5 border-l border-border/80">
                  <!-- Quick browse-all pill -->
                  <NuxtLink
                    v-if="currentPackage.kind === 'components' || currentPackage.kind === 'api'"
                    :to="`/${pkg.slug}`"
                    :class="[
                      'flex items-center justify-between gap-2 mb-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors',
                      route.path === `/${pkg.slug}`
                        ? 'border-border-strong bg-accent-subtle text-fg'
                        : 'border-border bg-bg-elevated text-fg-muted hover:text-fg hover:border-border-strong',
                    ]"
                  >
                    <span class="flex items-center gap-1.5">
                      <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="7" height="7" x="3" y="3" rx="1" /><rect width="7" height="7" x="14" y="3" rx="1" /><rect width="7" height="7" x="14" y="14" rx="1" /><rect width="7" height="7" x="3" y="14" rx="1" />
                      </svg>
                      Browse all {{ countEntries(currentPackage) }}
                    </span>
                    <span class="font-mono text-[10px] opacity-70">{{ currentPackage.kind === 'components' ? 'ui' : 'api' }}</span>
                  </NuxtLink>

                  <!-- Compact category pills for components (Vue Bits-inspired quick filter) -->
                  <div
                    v-if="currentPackage.kind === 'components' && allComponentGroups.length > 1"
                    class="flex flex-wrap gap-1 mb-2"
                    role="tablist"
                    aria-label="Filter component category"
                  >
                    <button
                      type="button"
                      role="tab"
                      :aria-selected="selectedComponentGroup === 'All'"
                      :class="[
                        'px-2 py-0.5 rounded-md font-mono text-[10.5px] transition-colors cursor-pointer',
                        selectedComponentGroup === 'All'
                          ? 'bg-accent text-accent-fg font-medium'
                          : 'bg-bg-subtle text-fg-muted hover:text-fg hover:bg-bg-inset border border-border/70',
                      ]"
                      @click="selectedComponentGroup = 'All'"
                    >
                      All
                    </button>
                    <button
                      v-for="cg in allComponentGroups"
                      :key="cg.name"
                      type="button"
                      role="tab"
                      :aria-selected="selectedComponentGroup === cg.name"
                      :class="[
                        'px-2 py-0.5 rounded-md font-mono text-[10.5px] transition-colors cursor-pointer',
                        selectedComponentGroup === cg.name
                          ? 'bg-accent text-accent-fg font-medium'
                          : 'bg-bg-subtle text-fg-muted hover:text-fg hover:bg-bg-inset border border-border/70',
                      ]"
                      @click="selectedComponentGroup = selectedComponentGroup === cg.name ? 'All' : cg.name"
                    >
                      {{ shortGroupLabel[cg.name] ?? cg.name }}
                    </button>
                  </div>

                  <!-- Inline filter input -->
                  <div v-if="currentPackage.kind === 'api' || currentPackage.kind === 'components'" class="relative mb-2.5">
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none">
                      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
                    </svg>
                    <input
                      v-model="navQuery"
                      type="text"
                      aria-label="Filter sidebar navigation"
                      :placeholder="currentPackage.kind === 'components' ? `Filter ${countEntries(currentPackage)} components…` : `Filter ${countEntries(currentPackage)} items…`"
                      class="w-full h-8 pl-7 pr-6 text-[12px] rounded-lg bg-bg-subtle border border-border text-fg placeholder:text-fg-subtle focus:outline-none focus:border-border-strong transition-colors"
                    >
                    <button
                      v-if="navQuery"
                      type="button"
                      aria-label="Clear filter"
                      class="absolute right-1.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-5 h-5 rounded text-fg-subtle hover:text-fg cursor-pointer text-xs"
                      @click="navQuery = ''"
                    >
                      ×
                    </button>
                  </div>

                  <!-- Hand-authored guide pages -->
                  <div v-if="currentPackage.docs.length && !navQuery && selectedComponentGroup === 'All'" class="mt-3 mb-2.5">
                    <div class="px-1.5 pt-1 pb-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-fg-subtle">Guides</div>
                    <ul class="space-y-0.5">
                      <li v-if="getIntro(currentPackage)">
                        <NuxtLink
                          :to="`/${pkg.slug}`"
                          :class="[
                            'block py-1 px-2 text-[13px] rounded-md transition-colors truncate',
                            route.path === `/${pkg.slug}`
                              ? 'text-fg font-medium bg-accent-subtle'
                              : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                          ]"
                        >
                          Introduction
                        </NuxtLink>
                      </li>
                      <li v-for="s in getDocSections(currentPackage)" :key="s.slug">
                        <NuxtLink
                          :to="`/${pkg.slug}/${s.slug}`"
                          :data-nav-active="isActive(pkg.slug, s.slug) ? 'true' : undefined"
                          :class="[
                            'block py-1 px-2 text-[13px] rounded-md transition-colors truncate',
                            isActive(pkg.slug, s.slug)
                              ? 'text-fg font-medium bg-accent-subtle'
                              : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                          ]"
                        >
                          {{ s.title }}
                        </NuxtLink>
                      </li>
                    </ul>
                  </div>

                  <!-- api: collapsible categories -->
                  <template v-if="currentPackage.kind === 'api'">
                    <div v-if="navQuery && visibleCategories.length === 0" class="py-2 px-1.5 font-mono text-[11px] text-fg-subtle">
                      no matches
                    </div>

                    <div v-for="cat in visibleCategories" :key="cat.slug" class="mb-1">
                      <button
                        type="button"
                        class="w-full flex items-center gap-1.5 py-1 px-1.5 rounded-md cursor-pointer group/cat hover:bg-bg-inset/60 transition-colors"
                        @click="toggleCategory(cat.slug)"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24"
                          fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
                          :class="[
                            'shrink-0 text-fg-subtle transition-transform duration-150',
                            isCategoryOpen(cat.slug) ? 'rotate-90' : '',
                          ]"
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                        <span class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle group-hover/cat:text-fg-muted transition-colors truncate">{{ cat.name }}</span>
                        <span class="ml-auto font-mono text-[10px] text-fg-subtle tabular-nums">{{ cat.items.length }}</span>
                      </button>

                      <ul v-if="isCategoryOpen(cat.slug)" class="mt-0.5 mb-1.5 space-y-0.5">
                        <li v-for="item in cat.items" :key="item.slug">
                          <NuxtLink
                            :to="`/${pkg.slug}/${item.slug}`"
                            :data-nav-active="isActive(pkg.slug, item.slug) ? 'true' : undefined"
                            :class="[
                              'flex items-center gap-1.5 py-1 px-2 text-[12.5px] rounded-md font-mono transition-colors',
                              isActive(pkg.slug, item.slug)
                                ? 'text-fg font-medium bg-accent-subtle'
                                : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                            ]"
                          >
                            <span class="truncate">{{ item.name }}</span>
                          </NuxtLink>
                        </li>
                      </ul>
                    </div>
                  </template>

                  <!-- components: collapsible & filterable groups -->
                  <template v-else-if="currentPackage.kind === 'components'">
                    <div v-if="navQuery && visibleComponentGroups.length === 0" class="py-2 px-1.5 font-mono text-[11px] text-fg-subtle">
                      no matches
                    </div>

                    <div v-for="group in visibleComponentGroups" :key="group.name" class="mb-1">
                      <button
                        type="button"
                        class="w-full flex items-center gap-1.5 py-1 px-1.5 rounded-md cursor-pointer group/cat hover:bg-bg-inset/60 transition-colors"
                        @click="toggleComponentGroup(group.name)"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24"
                          fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
                          :class="[
                            'shrink-0 text-fg-subtle transition-transform duration-150',
                            isComponentGroupOpen(group.name) ? 'rotate-90' : '',
                          ]"
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                        <span class="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle group-hover/cat:text-fg-muted transition-colors truncate">{{ group.name }}</span>
                        <span class="ml-auto font-mono text-[10px] text-fg-subtle tabular-nums">{{ group.components.length }}</span>
                      </button>

                      <ul v-if="isComponentGroupOpen(group.name)" class="mt-0.5 mb-1.5 space-y-0.5">
                        <li v-for="c in group.components" :key="c.slug">
                          <NuxtLink
                            :to="`/${pkg.slug}/${c.slug}`"
                            :data-nav-active="isActive(pkg.slug, c.slug) ? 'true' : undefined"
                            :class="[
                              'flex items-center justify-between gap-1.5 py-1 px-2 text-[13px] rounded-md transition-colors',
                              isActive(pkg.slug, c.slug)
                                ? 'text-fg font-medium bg-accent-subtle'
                                : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                            ]"
                          >
                            <span class="truncate">{{ c.name }}</span>
                          </NuxtLink>
                        </li>
                      </ul>
                    </div>
                  </template>

                  <!-- guide -->
                  <ul v-else class="space-y-0.5">
                    <li v-for="s in currentPackage.sections" :key="s.slug">
                      <NuxtLink
                        :to="`/${pkg.slug}/${s.slug}`"
                        :data-nav-active="isActive(pkg.slug, s.slug) ? 'true' : undefined"
                        :class="[
                          'block py-1 px-2 text-[13px] rounded-md transition-colors truncate',
                          isActive(pkg.slug, s.slug)
                            ? 'text-fg font-medium bg-accent-subtle'
                            : 'text-fg-muted hover:text-fg hover:bg-bg-inset/70',
                        ]"
                      >
                        {{ s.title }}
                      </NuxtLink>
                    </li>
                  </ul>
                </div>
              </li>
            </ul>
          </div>
        </nav>
      </aside>

      <!-- Mobile overlay -->
      <div
        v-if="isSidebarOpen"
        class="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden overscroll-contain"
        @click="isSidebarOpen = false"
      />

      <!-- Main content -->
      <main class="flex-1 min-w-0 py-9 lg:pl-10">
        <slot />
      </main>
    </div>
  </div>
</template>

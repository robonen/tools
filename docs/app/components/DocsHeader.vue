<script setup lang="ts">
defineProps<{
  showMenuButton?: boolean;
}>();

const emit = defineEmits<{
  toggleSidebar: [];
}>();

const route = useRoute();

const navLinks = [
  { to: '/primitives', label: 'Primitives', match: '/primitives' },
  { to: '/vue', label: 'Vue', match: '/vue' },
  { to: '/writekit', label: 'Writekit', match: '/writekit' },
  { to: '/verify', label: 'Verify', match: '/verify' },
  { to: '/stdlib', label: 'Core', match: '/stdlib' },
  { to: '/get-started/mcp', label: 'MCP', match: '/get-started/mcp' },
];

function isNavActive(match: string): boolean {
  if (match === '/stdlib')
    return ['/stdlib', '/platform', '/fetch', '/encoding', '/crdt'].some(p => route.path.startsWith(p));
  return route.path === match || route.path.startsWith(`${match}/`);
}
</script>

<template>
  <header
    class="sticky top-0 z-50 border-b border-border backdrop-blur-xl"
    style="background-color: var(--header-bg)"
  >
    <div class="mx-auto max-w-360 flex items-center gap-3 px-4 h-14 sm:px-6">
      <button
        v-if="showMenuButton"
        type="button"
        class="lg:hidden inline-flex items-center justify-center w-9 h-9 -ml-1.5 rounded-lg text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors cursor-pointer"
        aria-label="Toggle navigation"
        @click="emit('toggleSidebar')"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      <!-- Monochrome architectural mark + wordmark -->
      <NuxtLink to="/" class="group flex items-center gap-2.5 shrink-0">
        <span
          class="inline-flex items-center justify-center w-6 h-6 rounded-md bg-fg text-bg transition-transform duration-150 group-active:scale-[0.95]"
          aria-hidden="true"
        >
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
            <path d="M3 3.5h4.2L13 12.5H8.8L3 3.5Z" fill="currentColor" />
            <path d="M9.6 3.5H13v4.2L9.6 3.5Z" fill="currentColor" fill-opacity="0.48" />
          </svg>
        </span>
        <span class="text-[14px] font-semibold tracking-tight text-fg">
          robonen
        </span>
        <span class="text-border-strong">/</span>
        <span class="text-[13px] text-fg-muted font-medium">
          docs
        </span>
      </NuxtLink>

      <!-- Primary links -->
      <nav aria-label="Primary" class="hidden md:flex items-center gap-0.5 ml-5">
        <NuxtLink
          v-for="item in navLinks"
          :key="item.to"
          :to="item.to"
          :class="[
            'px-2.5 py-1.5 rounded-lg text-[13px] transition-colors',
            isNavActive(item.match)
              ? 'text-fg bg-accent-subtle font-medium'
              : 'text-fg-muted hover:text-fg hover:bg-accent-subtle/60',
          ]"
        >
          {{ item.label }}
        </NuxtLink>
      </nav>

      <!-- Right actions -->
      <div class="ml-auto flex items-center gap-1.5">
        <DocsSearch />

        <DocsThemeToggle />

        <a
          href="https://github.com/robonen/tools"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center w-9 h-9 rounded-lg text-fg-muted hover:text-fg hover:bg-bg-inset transition-colors"
          aria-label="GitHub"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
          </svg>
        </a>
      </div>
    </div>
  </header>
</template>

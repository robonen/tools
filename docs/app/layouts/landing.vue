<template>
  <div class="relative isolate min-h-screen flex flex-col">
    <ClientOnly>
      <LandingAmbientBg />
    </ClientOnly>

    <DocsHeader />

    <main class="flex-1 min-w-0">
      <slot />
    </main>

    <footer class="relative overflow-hidden border-t border-border mt-16">
      <div class="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-16 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs text-fg-subtle relative z-10">
        <NuxtLink to="/primitives" class="hover:text-fg transition-colors">Primitives</NuxtLink>
        <NuxtLink to="/vue" class="hover:text-fg transition-colors">Vue</NuxtLink>
        <NuxtLink to="/writekit" class="hover:text-fg transition-colors">Writekit</NuxtLink>
        <NuxtLink to="/verify" class="hover:text-fg transition-colors">Verify</NuxtLink>
        <NuxtLink to="/stdlib" class="hover:text-fg transition-colors">Core</NuxtLink>
        <NuxtLink to="/get-started/mcp" class="hover:text-fg transition-colors">MCP</NuxtLink>
        <a href="/llms.txt" class="hover:text-fg transition-colors">llms.txt</a>
        <a href="https://github.com/robonen/tools" target="_blank" rel="noopener noreferrer" class="hover:text-fg transition-colors">GitHub</a>
      </div>

      <div class="footer-dots pointer-events-none absolute inset-x-0 bottom-0 h-16 opacity-60" aria-hidden="true" />
    </footer>
  </div>
</template>

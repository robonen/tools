<script setup lang="ts">
import { ref } from 'vue';
import {
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuRoot,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from '@robonen/primitives';

const value = ref('');

const products = [
  { title: 'Analytics', desc: 'Real-time dashboards for every metric.', glyph: '↗' },
  { title: 'Automation', desc: 'Workflows that run themselves.', glyph: '⇄' },
  { title: 'Reports', desc: 'Share insights with your team.', glyph: '¶' },
  { title: 'Integrations', desc: 'Connect the tools you already use.', glyph: '◇' },
];

const resources = [
  { title: 'Documentation', desc: 'Guides and API reference.' },
  { title: 'Changelog', desc: 'What shipped this week.' },
  { title: 'Community', desc: 'Ask questions, share patterns.' },
];

const triggerClass = 'group inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium text-fg outline-none transition-colors hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-bg-subtle cursor-pointer';
const linkClass = 'inline-flex items-center rounded-md px-3 py-2 text-sm font-medium text-fg no-underline outline-none transition-colors hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-ring data-[active]:bg-accent-subtle';
</script>

<template>
  <NavigationMenuRoot
    v-model="value"
    class="demo-card relative flex w-full justify-center p-1.5 shadow-sm"
  >
    <NavigationMenuList class="flex list-none items-center gap-1 p-0">
      <NavigationMenuItem value="products">
        <NavigationMenuTrigger :class="triggerClass">
          Products
          <svg
            class="size-3.5 text-fg-muted transition-transform duration-200 group-data-[state=open]:rotate-180"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </NavigationMenuTrigger>
        <NavigationMenuContent
          class="grid w-[min(86vw,28rem)] grid-cols-1 sm:grid-cols-2 gap-1 p-3 outline-none"
        >
          <NavigationMenuLink
            v-for="item in products"
            :key="item.title"
            href="#"
            class="flex gap-3 rounded-lg p-3 no-underline outline-none transition-colors hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-ring"
            @click.prevent
          >
            <span class="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-md border border-border bg-bg-inset font-mono text-xs text-fg" aria-hidden="true">{{ item.glyph }}</span>
            <span class="flex flex-col gap-0.5">
              <span class="text-sm font-medium text-fg">{{ item.title }}</span>
              <span class="text-xs text-fg-muted">{{ item.desc }}</span>
            </span>
          </NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>

      <NavigationMenuItem value="resources">
        <NavigationMenuTrigger :class="triggerClass">
          Resources
          <svg
            class="size-3.5 text-fg-muted transition-transform duration-200 group-data-[state=open]:rotate-180"
            viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </NavigationMenuTrigger>
        <NavigationMenuContent class="flex w-64 flex-col gap-1 p-3 outline-none">
          <NavigationMenuLink
            v-for="item in resources"
            :key="item.title"
            href="#"
            class="flex flex-col gap-0.5 rounded-lg p-3 no-underline outline-none transition-colors hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-ring"
            @click.prevent
          >
            <span class="text-sm font-medium text-fg">{{ item.title }}</span>
            <span class="text-xs text-fg-muted">{{ item.desc }}</span>
          </NavigationMenuLink>
        </NavigationMenuContent>
      </NavigationMenuItem>

      <NavigationMenuItem value="pricing">
        <NavigationMenuLink href="#" active :class="linkClass" @click.prevent>
          Pricing
        </NavigationMenuLink>
      </NavigationMenuItem>

      <NavigationMenuIndicator
        class="absolute top-full left-0 z-10 flex h-2 items-end justify-center overflow-hidden transition-[width,transform] duration-200 data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
        :style="{
          width: 'var(--primitives-navigation-menu-indicator-size)',
          transform: 'translateX(var(--primitives-navigation-menu-indicator-position))',
        }"
      >
        <span class="relative top-1 h-2 w-2 rotate-45 rounded-tl-sm border-l border-t border-border bg-bg-elevated" />
      </NavigationMenuIndicator>
    </NavigationMenuList>

    <NavigationMenuViewport
      class="demo-card fixed z-50 mt-2 overflow-hidden shadow-xl transition-[width,height] duration-200"
      :style="{
        left: 'var(--primitives-navigation-menu-viewport-left)',
        top: 'var(--primitives-navigation-menu-viewport-top)',
        width: 'var(--primitives-navigation-menu-viewport-width)',
        height: 'var(--primitives-navigation-menu-viewport-height)',
      }"
    />
  </NavigationMenuRoot>
</template>

<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue';
import { useCookie } from './index';

// One reactive cookie for the consent preferences. In browsers with the
// Cookie Store API changes from other tabs (and even server Set-Cookie
// responses) sync automatically; elsewhere writes still sync between
// components on this page.
const { state: consent, isReady } = useCookie('demo:consent', {
  analytics: false,
  marketing: false,
}, { maxAge: 60 * 60 * 24 });

// A second instance bound to the same cookie — flips in sync with the first.
// writeDefaults is off so this read-only mirror never races the first
// instance's attributes (it has no maxAge of its own).
const { state: mirror } = useCookie('demo:consent', {
  analytics: false,
  marketing: false,
}, { writeDefaults: false });

const categories = [
  { key: 'analytics', label: 'Analytics', hint: 'Usage metrics' },
  { key: 'marketing', label: 'Marketing', hint: 'Personalized ads' },
] as const;

function toggle(key: (typeof categories)[number]['key']) {
  consent.value = { ...consent.value, [key]: !consent.value[key] };
}

// Probing `globalThis` keeps this SSR-safe without a browser-only guard.
const supportsCookieStore = 'cookieStore' in globalThis;

// Show the raw cookie as the browser stores it.
const rawCookie = ref('');

watchEffect(() => {
  void consent.value;
  void mirror.value;

  if (typeof document !== 'undefined')
    rawCookie.value = document.cookie.split('; ').find(part => part.startsWith('demo%3Aconsent=')) ?? '(no cookie)';
});

const accepted = computed(() => Object.values(consent.value).filter(Boolean).length);
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="flex items-center justify-between">
      <span class="demo-label">Cookie consent</span>
      <span class="demo-badge">
        <span class="h-1.5 w-1.5 rounded-full" :class="isReady ? 'bg-emerald-500' : 'bg-fg-subtle animate-pulse'" />
        {{ supportsCookieStore ? 'Cookie Store API' : 'document.cookie' }}
      </span>
    </div>

    <div class="demo-card flex flex-col gap-2.5 p-4">
      <button
        v-for="category in categories"
        :key="category.key"
        type="button"
        role="switch"
        :aria-checked="consent[category.key]"
        class="flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition active:scale-[0.99]"
        :class="consent[category.key]
          ? 'border-border-strong bg-accent-subtle'
          : 'border-border bg-bg-inset hover:border-border-strong'"
        @click="toggle(category.key)"
      >
        <span class="flex flex-col">
          <span class="text-sm font-medium text-fg">{{ category.label }}</span>
          <span class="text-xs text-fg-subtle">{{ category.hint }}</span>
        </span>
        <span
          class="relative h-5 w-9 shrink-0 rounded-full border transition"
          :class="consent[category.key] ? 'border-transparent bg-accent' : 'border-border-strong bg-bg-elevated'"
        >
          <span
            class="absolute top-0.5 size-3.5 rounded-full shadow-xs transition-all"
            :class="consent[category.key]
              ? 'left-4.5 bg-accent-fg'
              : 'left-0.5 bg-fg-muted dark:bg-fg'"
          />
        </span>
      </button>
    </div>

    <div class="flex flex-col gap-2 rounded-lg border border-border bg-bg-inset p-3 text-xs">
      <div class="flex items-center justify-between">
        <span class="demo-label">Mirror instance</span>
        <span class="font-mono text-fg-muted">{{ accepted }}/{{ categories.length }} accepted</span>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <span
          v-for="category in categories"
          :key="category.key"
          class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg-elevated px-2 py-0.5 font-mono text-fg"
        >
          <span class="size-1.5 rounded-full" :class="mirror[category.key] ? 'bg-emerald-500' : 'bg-fg-subtle'" />
          {{ category.key }}: {{ mirror[category.key] }}
        </span>
      </div>
      <div class="truncate border-t border-border pt-2 font-mono text-[11px] text-fg-muted" :title="rawCookie">
        {{ rawCookie }}
      </div>
    </div>

    <p class="text-xs text-fg-subtle">
      Both cards bind to the same cookie (24h Max-Age) — toggling one updates the other through cookie change events.
    </p>
  </div>
</template>

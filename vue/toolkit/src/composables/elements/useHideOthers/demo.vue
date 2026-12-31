<script setup lang="ts">
import { nextTick, ref, useTemplateRef, watch } from 'vue';
import { useHideOthers } from './index';

const active = ref(false);
const dialogCard = useTemplateRef<HTMLElement>('dialogCard');
const navCard = useTemplateRef<HTMLElement>('navCard');
const feedCard = useTemplateRef<HTMLElement>('feedCard');

const navHidden = ref(false);
const feedHidden = ref(false);

// Siblings of `dialogCard` receive aria-hidden="true" while active is true.
useHideOthers(() => (active.value ? dialogCard.value : null));

watch(active, async () => {
  await nextTick();
  await nextTick();
  navHidden.value = navCard.value?.getAttribute('aria-hidden') === 'true';
  feedHidden.value = feedCard.value?.getAttribute('aria-hidden') === 'true';
});
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="flex items-center justify-between">
      <span class="demo-label">Assistive tree isolation</span>
      <button
        type="button"
        :class="active ? 'demo-btn' : 'demo-btn-primary'"
        @click="active = !active"
      >
        {{ active ? 'Release siblings' : 'Isolate modal card' }}
      </button>
    </div>

    <div class="flex flex-col gap-2">
      <div
        ref="navCard"
        class="flex items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2.5 transition-opacity"
        :class="navHidden ? 'opacity-45' : 'opacity-100'"
      >
        <span class="text-sm text-fg-muted">App header &amp; navigation</span>
        <span class="demo-badge font-mono text-[11px]">
          aria-hidden={{ navHidden ? '"true"' : 'null' }}
        </span>
      </div>

      <div
        ref="dialogCard"
        role="region"
        aria-label="Isolated dialog surface"
        class="demo-card flex items-center justify-between px-3.5 py-3 transition"
        :class="active ? 'border-border-strong ring-2 ring-ring' : ''"
      >
        <div>
          <p class="text-sm font-medium text-fg">Active modal target</p>
          <p class="text-xs text-fg-subtle">Remains exposed to screen readers</p>
        </div>
        <span
          class="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium"
          :class="active
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
            : 'border-border bg-bg-inset text-fg-muted'"
        >
          {{ active ? 'visible' : 'idle' }}
        </span>
      </div>

      <div
        ref="feedCard"
        class="flex items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2.5 transition-opacity"
        :class="feedHidden ? 'opacity-45' : 'opacity-100'"
      >
        <span class="text-sm text-fg-muted">Background feed &amp; footer</span>
        <span class="demo-badge font-mono text-[11px]">
          aria-hidden={{ feedHidden ? '"true"' : 'null' }}
        </span>
      </div>
    </div>

    <p class="text-xs text-fg-subtle">
      <code class="font-mono">useHideOthers</code> marks non-ancestor DOM branches <code class="font-mono">aria-hidden="true"</code> and restores previous attributes on release or unmount.
    </p>
  </div>
</template>

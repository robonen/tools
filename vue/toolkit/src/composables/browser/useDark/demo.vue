<script setup lang="ts">
import { ref } from 'vue';
import { useDark } from './index';

const target = ref<HTMLElement>();

// Scope the toggle to the demo card via a data attribute so it does not
// override the docs site's own theme. `storageKey: null` keeps it in memory.
const isDark = useDark({
  selector: target,
  attribute: 'data-demo-mode',
  valueDark: 'dark',
  valueLight: 'light',
  storageKey: null,
});

function toggle() {
  isDark.value = !isDark.value;
}
</script>

<template>
  <div
    ref="target"
    data-demo-mode
    class="demo-stack max-w-sm"
  >
    <div class="demo-card flex items-center justify-between p-4">
      <div class="flex items-center gap-3">
        <span
          class="flex size-10 items-center justify-center rounded-lg border text-lg transition-colors"
          :class="isDark
            ? 'border-transparent bg-accent text-accent-fg'
            : 'border-border bg-bg-inset text-fg'"
        >
          {{ isDark ? '☾' : '☀' }}
        </span>
        <div>
          <p class="text-sm font-medium text-fg">{{ isDark ? 'Dark mode' : 'Light mode' }}</p>
          <p class="font-mono text-xs text-fg-subtle">isDark = {{ isDark }}</p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        :aria-checked="isDark"
        class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition focus:outline-none focus:ring-2 focus:ring-ring"
        :class="isDark ? 'border-transparent bg-accent' : 'border-border-strong bg-bg-inset'"
        @click="toggle"
      >
        <span
          class="inline-block size-5 transform rounded-full shadow-xs transition-transform"
          :class="isDark
            ? 'translate-x-6 bg-accent-fg'
            : 'translate-x-1 bg-white ring-1 ring-black/10 dark:bg-fg dark:ring-0'"
        />
      </button>
    </div>

    <div class="rounded-lg border border-border bg-bg-inset p-3">
      <p class="demo-label mb-2">Preview surface</p>
      <div class="flex items-center gap-2">
        <span class="inline-flex items-center gap-1.5 rounded-md border border-border bg-bg px-2 py-0.5 text-xs font-medium text-fg-muted">
          data-demo-mode = "{{ isDark ? 'dark' : 'light' }}"
        </span>
      </div>
    </div>

    <p class="text-xs text-fg-subtle">
      Writing the boolean toggles the attribute on this card. When the requested state
      matches your OS preference, <code class="font-mono text-fg-muted">useDark</code>
      falls back to <code class="font-mono text-fg-muted">auto</code> to keep tracking it.
    </p>
  </div>
</template>

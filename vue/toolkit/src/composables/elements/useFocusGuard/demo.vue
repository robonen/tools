<script setup lang="ts">
import { defineComponent, h, ref } from 'vue';
import { useFocusGuard } from './index';

// useFocusGuard() returns void: on mount it inserts a pair of invisible,
// focusable sentinel elements at the boundaries of the DOM tree. They keep
// focus order consistent (e.g. for modal/overlay focus management) and are
// removed when the last consumer unmounts.

// Mount the guard through a child so we can toggle it on/off in the demo.
const GuardHost = defineComponent({
  name: 'GuardHost',
  setup() {
    useFocusGuard('demo-guard');
    return () => h('span', { class: 'sr-only' }, 'focus guards mounted');
  },
});

const enabled = ref(false);
const focused = ref<string | null>(null);
const guardCount = ref(0);

function refreshGuardCount() {
  if (typeof document === 'undefined')
    return;
  guardCount.value = document.querySelectorAll('[data-focus-guard]').length;
}

const fields = [
  { id: 'fg-name', label: 'Name', value: 'Ada Lovelace' },
  { id: 'fg-email', label: 'Email', value: 'ada@analytical.engine' },
];

function toggleGuards() {
  enabled.value = !enabled.value;
  setTimeout(refreshGuardCount, 0);
}
</script>

<template>
  <div class="demo-stack max-w-sm">
    <component :is="GuardHost" v-if="enabled" />

    <div class="flex items-center justify-between">
      <span class="demo-label">Focus guards</span>
      <span
        class="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-xs font-medium transition"
        :class="enabled
          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
          : 'border-border bg-bg-inset text-fg-muted'"
      >
        <span class="size-1.5 rounded-full" :class="enabled ? 'bg-emerald-500' : 'bg-fg-subtle'" />
        {{ enabled ? `${guardCount} sentinels in body` : '0 sentinels' }}
      </span>
    </div>

    <div v-if="enabled" class="rounded-lg border border-dashed border-border-strong bg-bg-inset px-3 py-1.5 font-mono text-[11px] text-fg-muted">
      &lt;span data-focus-guard tabindex="0"&gt; (start of body)
    </div>

    <!-- A small focusable form to feel tab order with the guards active. -->
    <div class="demo-card flex flex-col gap-3 p-4">
      <div v-for="f in fields" :key="f.id" class="flex flex-col gap-1">
        <label class="demo-label" :for="f.id">{{ f.label }}</label>
        <input
          :id="f.id"
          :value="f.value"
          type="text"
          class="demo-input"
          @focus="focused = f.label"
          @blur="focused = null"
        >
      </div>

      <button
        type="button"
        class="demo-btn-primary"
        @focus="focused = 'Submit'"
        @blur="focused = null"
      >
        Submit
      </button>
    </div>

    <div v-if="enabled" class="rounded-lg border border-dashed border-border-strong bg-bg-inset px-3 py-1.5 font-mono text-[11px] text-fg-muted">
      &lt;span data-focus-guard tabindex="0"&gt; (end of body)
    </div>

    <div class="flex items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2 font-mono text-xs tabular-nums text-fg">
      <span class="text-fg-subtle">focused</span>
      <span>{{ focused ?? 'none' }}</span>
    </div>

    <button
      type="button"
      :class="enabled ? 'demo-btn' : 'demo-btn-primary'"
      @click="toggleGuards"
    >
      {{ enabled ? 'Remove focus guards' : 'Mount focus guards' }}
    </button>

    <p class="text-xs text-fg-subtle">
      Sentinels keep browser focus inside the document when a modal trap sits at the very start or end of <code class="font-mono">&lt;body&gt;</code>.
    </p>
  </div>
</template>

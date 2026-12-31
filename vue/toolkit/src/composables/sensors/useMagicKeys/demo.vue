<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { useMagicKeys } from './index';

const stage = useTemplateRef<HTMLElement>('stage');
const stageFocused = ref(false);

// Only intercept browser/docs shortcuts (Cmd+K, Ctrl+S) when the demo stage
// itself has focus so global docs navigation works normally elsewhere.
const keys = useMagicKeys({
  passive: false,
  onEventFired(e) {
    if (!stageFocused.value && !stage.value?.contains(document.activeElement))
      return;
    if ((e.ctrlKey || e.metaKey) && ['s', 'k', 'a'].includes(e.key.toLowerCase()) && e.type === 'keydown') {
      e.preventDefault();
      e.stopPropagation();
    }
  },
});

const { current, reset } = keys;

// Combos are accessed as proxy properties returning ComputedRef<boolean>.
const save = keys['ctrl+s'];
const search = keys['cmd+k'];
const selectAll = keys['ctrl+a'];

const log = ref<string[]>([]);
function fire(action: string) {
  if (!stageFocused.value)
    return;
  log.value = [`${new Date().toLocaleTimeString(undefined, { hour12: false })} · ${action}`, ...log.value].slice(0, 4);
}

// Each combo computed flips true exactly when the chord completes.
watch(save, v => v && fire('Save (Ctrl+S)'));
watch(search, v => v && fire('Search (Cmd+K)'));
watch(selectAll, v => v && fire('Select all (Ctrl+A)'));

const pressed = computed(() => (stageFocused.value ? [...current] : []));

const combos = computed(() => [
  { label: 'Ctrl + S', active: stageFocused.value && save.value },
  { label: 'Cmd + K', active: stageFocused.value && search.value },
  { label: 'Ctrl + A', active: stageFocused.value && selectAll.value },
]);
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div
      ref="stage"
      tabindex="0"
      class="demo-card cursor-pointer p-4 transition focus:border-border-strong focus:outline-none focus:ring-2 focus:ring-ring"
      @focus="stageFocused = true"
      @blur="stageFocused = false; reset()"
    >
      <div class="flex items-center justify-between gap-2">
        <span class="demo-label">Keyboard capture area</span>
        <span class="demo-badge">
          <span class="size-1.5 rounded-full" :class="stageFocused ? 'bg-emerald-500' : 'bg-fg-subtle'" />
          {{ stageFocused ? 'Focused — press chords' : 'Click to focus' }}
        </span>
      </div>

      <div class="mt-3 flex min-h-9 flex-wrap items-center gap-1.5">
        <kbd
          v-for="key in pressed"
          :key="key"
          class="inline-flex min-w-7 items-center justify-center rounded-md border border-border-strong bg-bg-inset px-2 py-1 font-mono text-xs font-semibold text-fg shadow-xs"
        >
          {{ key === ' ' ? 'Space' : key }}
        </kbd>
        <span v-if="!pressed.length" class="text-sm text-fg-subtle">
          {{ stageFocused ? 'Hold any key or chord…' : 'Click this card, then try Ctrl+S, Cmd+K, or Ctrl+A' }}
        </span>
      </div>
    </div>

    <div class="grid grid-cols-3 gap-2">
      <div
        v-for="combo in combos"
        :key="combo.label"
        class="flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-center text-xs font-medium transition"
        :class="combo.active
          ? 'border-accent bg-accent-subtle text-accent-text'
          : 'border-border bg-bg-inset text-fg-muted'"
      >
        {{ combo.label }}
      </div>
    </div>

    <div class="rounded-lg border border-border bg-bg-inset p-3 font-mono text-xs text-fg tabular-nums">
      <div class="mb-1.5 text-fg-subtle">Triggered actions</div>
      <ul v-if="log.length" class="flex flex-col gap-0.5">
        <li v-for="entry in log" :key="entry" class="text-fg-muted">{{ entry }}</li>
      </ul>
      <span v-else class="text-fg-subtle">Waiting for a chord…</span>
    </div>
  </div>
</template>

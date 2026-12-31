<script setup lang="ts">
import { computed, ref } from 'vue';
import { combineRefs } from './index';

const boxEl = ref<HTMLElement | null>(null);
const mounted = ref(true);
const rerenders = ref(0);
const bindCalls = ref(0);
const lastTag = ref('none');

function trackBind(el: HTMLElement | null) {
  bindCalls.value++;
  lastTag.value = el ? `<${el.tagName.toLowerCase()}>` : 'null';
}

// Re-evaluated on every `rerenders` increment, yet `combineRefs` returns the
// exact same cached function identity — so Vue does NOT unbind & rebind `:ref`.
const combinedRef = computed(() => {
  void rerenders.value;
  return combineRefs<HTMLElement | null>(boxEl, trackBind);
});
</script>

<template>
  <div class="demo-stack max-w-md text-fg">
    <div class="demo-card space-y-3 p-4">
      <div class="flex items-center justify-between">
        <span class="demo-label">Stable cached :ref</span>
        <span class="demo-badge font-mono tabular-nums">bind calls: {{ bindCalls }}</span>
      </div>

      <div
        v-if="mounted"
        :ref="combinedRef"
        class="rounded-lg border border-border bg-bg-subtle p-3.5 text-sm text-fg"
      >
        <div class="font-medium">Target element</div>
        <div class="mt-0.5 font-mono text-xs text-fg-muted">
          boxEl: {{ boxEl ? `<${boxEl.tagName.toLowerCase()}>` : 'null' }} · callback: {{ lastTag }}
        </div>
      </div>
      <div v-else class="rounded-lg border border-dashed border-border p-3.5 text-center font-mono text-xs text-fg-subtle">
        unmounted (both refs received null)
      </div>

      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="demo-btn text-xs"
          @click="rerenders++"
        >
          Re-evaluate computed ({{ rerenders }})
        </button>
        <button
          type="button"
          class="demo-btn text-xs"
          @click="mounted = !mounted"
        >
          {{ mounted ? 'Unmount element' : 'Mount element' }}
        </button>
      </div>
    </div>
  </div>
</template>

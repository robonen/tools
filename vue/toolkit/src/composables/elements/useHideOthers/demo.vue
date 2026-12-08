<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { useHideOthers } from './index';

const open = ref(false);
const panel = useTemplateRef<HTMLElement>('panel');

// Siblings of the panel get aria-hidden while it is open
useHideOthers(() => (open.value ? panel.value : null));
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card p-4">
      <p class="text-sm text-fg-muted">
        While the panel is open, everything else on the page is hidden from screen readers
        (inspect <code>aria-hidden</code> in devtools).
      </p>
      <button type="button" class="demo-btn-primary mt-3" @click="open = !open">
        {{ open ? 'Close' : 'Open' }} panel
      </button>
    </div>

    <Teleport to="body">
      <div
        v-if="open"
        ref="panel"
        role="dialog"
        aria-label="Example panel"
        class="demo-card fixed bottom-4 right-4 z-50 p-4"
      >
        <p class="text-sm">
          Only this panel is visible to assistive technologies.
        </p>
        <button type="button" class="demo-btn mt-3" @click="open = false">
          Close
        </button>
      </div>
    </Teleport>
  </div>
</template>

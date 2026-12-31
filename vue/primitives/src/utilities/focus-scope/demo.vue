<script setup lang="ts">
import { FocusScope } from '@robonen/primitives';
import { ref } from 'vue';

const active = ref(false);
const trapped = ref(true);
const loop = ref(true);
</script>

<template>
  <div class="demo-card flex w-full max-w-md flex-col gap-4 p-5 text-fg">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <div class="text-sm font-semibold">Focus containment</div>
        <div class="text-xs text-fg-subtle">Press Tab inside the scope to test cycling</div>
      </div>

      <button
        type="button"
        :class="active ? 'demo-btn' : 'demo-btn-primary'"
        @click="active = !active"
      >
        {{ active ? 'Release scope' : 'Activate scope' }}
      </button>
    </div>

    <div class="flex items-center gap-4 text-xs text-fg-muted">
      <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
        <input v-model="trapped" type="checkbox" class="rounded">
        <span>trapped</span>
      </label>
      <label class="inline-flex items-center gap-1.5 cursor-pointer select-none">
        <input v-model="loop" type="checkbox" class="rounded">
        <span>loop</span>
      </label>
    </div>

    <FocusScope
      v-if="active"
      :trapped="trapped"
      :loop="loop"
      class="space-y-3 rounded-xl border border-border-strong bg-bg-subtle p-4"
    >
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-fg">Active FocusScope</span>
        <span class="demo-badge font-mono">Tab / Shift+Tab</span>
      </div>

      <input
        type="text"
        placeholder="First tabbable input"
        class="demo-input py-1.5 text-xs"
      >
      <input
        type="text"
        placeholder="Second tabbable input"
        class="demo-input py-1.5 text-xs"
      >

      <div class="flex justify-end gap-2">
        <button type="button" class="demo-btn text-xs" @click="active = false">
          Close &amp; restore focus
        </button>
      </div>
    </FocusScope>

    <div v-else class="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-fg-subtle">
      Scope is unmounted. Click <strong>Activate scope</strong> — focus moves inside automatically and returns to the trigger on close.
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue';
import { useClickOutside } from './index';

const open = ref(false);
const dismissals = ref(0);
const lastPicked = ref<string>('—');

const menu = useTemplateRef<HTMLElement>('menu');

// Close the menu whenever a pointer-down lands outside it.
useClickOutside(menu, () => {
  if (open.value) {
    open.value = false;
    dismissals.value++;
  }
});

const options = ['Rename', 'Duplicate', 'Move to…', 'Archive'];
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card flex flex-col gap-2 p-4">
      <span class="demo-label">Click outside to dismiss</span>
      <p class="text-sm text-fg-muted">
        Open the menu, pick actions inside (stays open), then click anywhere outside to dismiss.
      </p>
    </div>

    <!-- Both trigger and menu live inside `ref="menu"`, so clicks inside keep it open -->
    <div ref="menu" class="relative">
      <button
        type="button"
        :aria-expanded="open"
        class="inline-flex w-full cursor-pointer items-center justify-between gap-1.5 rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm font-medium text-fg transition hover:border-border-strong hover:bg-bg-inset active:scale-[0.99]"
        @click="open = !open"
      >
        <span>Document actions</span>
        <span class="text-fg-subtle transition-transform" :class="{ 'rotate-180': open }">▾</span>
      </button>

      <Transition
        enter-active-class="transition duration-100"
        enter-from-class="opacity-0 -translate-y-1"
        leave-active-class="transition duration-100"
        leave-to-class="opacity-0 -translate-y-1"
      >
        <div
          v-if="open"
          role="menu"
          class="mt-1.5 overflow-hidden rounded-lg border border-border bg-bg-elevated p-1 shadow-md"
        >
          <button
            v-for="option in options"
            :key="option"
            type="button"
            role="menuitem"
            class="flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm text-fg transition hover:bg-bg-inset"
            @click="lastPicked = option"
          >
            <span>{{ option }}</span>
            <span v-if="lastPicked === option" class="font-mono text-xs text-fg-muted">picked</span>
          </button>
        </div>
      </Transition>
    </div>

    <div class="grid grid-cols-2 gap-2 font-mono text-xs tabular-nums">
      <div class="flex items-center justify-between rounded-lg border border-border bg-bg-inset px-3 py-2">
        <span class="text-fg-subtle">dismissals</span>
        <span class="font-bold text-fg">{{ dismissals }}</span>
      </div>
      <div class="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg-inset px-3 py-2">
        <span class="text-fg-subtle">picked</span>
        <span class="truncate font-medium text-fg">{{ lastPicked }}</span>
      </div>
    </div>
  </div>
</template>

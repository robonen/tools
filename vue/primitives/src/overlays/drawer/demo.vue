<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHandle,
  DrawerOverlay,
  DrawerPortal,
  DrawerRoot,
  DrawerTitle,
  DrawerTrigger,
} from '@robonen/primitives';

const open = ref(false);

const goals = [
  { id: 'focus', label: 'Deep focus', detail: '90 min, no notifications' },
  { id: 'move', label: 'Move', detail: 'A short walk after lunch' },
  { id: 'read', label: 'Read', detail: '20 pages before bed' },
];
const selected = ref(goals[0]!.id);
const currentGoal = computed(() => goals.find(g => g.id === selected.value) ?? goals[0]!);
</script>

<template>
  <div class="demo-card flex w-full max-w-sm items-center justify-between gap-4 p-4 text-fg">
    <div class="min-w-0">
      <div class="demo-label">Today's goal</div>
      <div class="mt-0.5 text-sm font-medium text-fg truncate">{{ currentGoal.label }}</div>
      <div class="text-xs text-fg-muted truncate">{{ currentGoal.detail }}</div>
    </div>

    <DrawerRoot v-model:open="open">
      <DrawerTrigger class="demo-btn shrink-0">
        Change
      </DrawerTrigger>

      <DrawerPortal>
        <DrawerOverlay class="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs" />
        <DrawerContent
          class="fixed inset-x-0 bottom-0 z-50 mt-24 flex flex-col rounded-t-2xl border-t border-border bg-bg-elevated outline-none"
        >
          <DrawerHandle class="mx-auto mt-3 mb-1 h-1.5 w-12 shrink-0 cursor-grab rounded-full bg-border-strong active:cursor-grabbing" />

          <div class="mx-auto w-full max-w-md px-5 pb-8 pt-2">
            <DrawerTitle class="text-base font-semibold text-fg">
              Set today's goal
            </DrawerTitle>
            <DrawerDescription class="mt-1 text-sm text-fg-muted">
              Pick one thing to focus on. Drag the handle down to dismiss.
            </DrawerDescription>

            <div class="mt-4 flex flex-col gap-2">
              <button
                v-for="goal in goals"
                :key="goal.id"
                type="button"
                class="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer"
                :class="selected === goal.id
                  ? 'border-border-strong bg-accent-subtle text-fg'
                  : 'border-border bg-bg text-fg hover:bg-bg-subtle'"
                @click="selected = goal.id"
              >
                <span>
                  <span class="font-medium">{{ goal.label }}</span>
                  <span class="block text-xs text-fg-muted">{{ goal.detail }}</span>
                </span>
                <span
                  v-if="selected === goal.id"
                  class="inline-flex size-5 items-center justify-center rounded-full bg-accent text-accent-fg"
                >
                  <svg class="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </span>
              </button>
            </div>

            <div class="mt-5 flex justify-end gap-2">
              <DrawerClose class="demo-btn">
                Cancel
              </DrawerClose>
              <button
                type="button"
                class="demo-btn-primary"
                @click="open = false"
              >
                Done
              </button>
            </div>
          </div>
        </DrawerContent>
      </DrawerPortal>
    </DrawerRoot>
  </div>
</template>

<script setup lang="ts">
import {
  SelectContent,
  SelectGroup,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectPortal,
  SelectRoot,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from '@robonen/primitives';
import { ref } from 'vue';

const value = ref<string | undefined>('cat');

const animalGroups = [
  {
    label: 'Pets',
    items: [
      { value: 'cat', label: 'Cat' },
      { value: 'dog', label: 'Dog' },
      { value: 'rabbit', label: 'Rabbit' },
      { value: 'hamster', label: 'Hamster', disabled: true },
    ],
  },
  {
    label: 'Wild',
    items: [
      { value: 'lion', label: 'Lion' },
      { value: 'tiger', label: 'Tiger' },
      { value: 'bear', label: 'Bear' },
      { value: 'wolf', label: 'Wolf' },
      { value: 'fox', label: 'Fox' },
    ],
  },
];

const itemClass
  = 'relative flex cursor-default select-none items-center rounded-md py-1.5 pl-7 pr-2 text-sm text-fg outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-accent data-[highlighted]:text-accent-fg';
</script>

<template>
  <div class="flex flex-col items-start gap-3 text-fg">
    <SelectRoot v-model="value" :items="animalGroups" name="animal">
      <SelectTrigger
        aria-label="Favorite animal"
        class="inline-flex w-56 items-center justify-between gap-2 rounded-lg border border-border bg-bg-elevated px-3 py-2 text-sm text-fg transition-colors hover:bg-bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[placeholder]:text-fg-subtle cursor-pointer"
      >
        <SelectValue placeholder="Pick an animal…" />
        <SelectIcon class="text-fg-muted">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </SelectIcon>
      </SelectTrigger>

      <SelectPortal>
        <SelectContent
          position="popper"
          :side-offset="6"
          class="z-50 w-[var(--primitives-select-trigger-width)] min-w-56 overflow-hidden rounded-xl border border-border bg-bg-elevated shadow-xl"
        >
          <SelectScrollUpButton class="flex h-6 items-center justify-center bg-bg-elevated text-fg-muted">
            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m18 15-6-6-6 6" />
            </svg>
          </SelectScrollUpButton>

          <SelectViewport class="max-h-60 p-1">
            <template v-for="(group, gi) in animalGroups" :key="group.label">
              <SelectSeparator v-if="gi > 0" class="my-1 h-px bg-border" />
              <SelectGroup>
                <SelectLabel class="px-2 py-1.5 text-xs font-medium text-fg-subtle">
                  {{ group.label }}
                </SelectLabel>
                <SelectItem
                  v-for="item in group.items"
                  :key="item.value"
                  :value="item.value"
                  :disabled="item.disabled"
                  :class="itemClass"
                >
                  <SelectItemIndicator class="absolute left-2 inline-flex items-center text-current">
                    <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </SelectItemIndicator>
                  <SelectItemText>{{ item.label }}</SelectItemText>
                </SelectItem>
              </SelectGroup>
            </template>
          </SelectViewport>

          <SelectScrollDownButton class="flex h-6 items-center justify-center bg-bg-elevated text-fg-muted">
            <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </SelectScrollDownButton>
        </SelectContent>
      </SelectPortal>
    </SelectRoot>

    <p class="text-xs text-fg-muted">
      Selected:
      <span class="font-medium text-fg">{{ value ?? 'none' }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import {
  MenuAnchor,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuItemIndicator,
  MenuLabel,
  MenuPortal,
  MenuRoot,
  MenuSeparator,
} from '@robonen/primitives';
import { ref } from 'vue';

const open = ref(false);
const snapToGrid = ref(true);
const lastPicked = ref('None');

const itemClass = 'flex cursor-default select-none items-center justify-between gap-4 rounded-md px-2.5 py-1.5 text-sm text-fg outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-fg';
</script>

<template>
  <div class="flex flex-col items-start gap-3 text-fg">
    <MenuRoot v-model:open="open" :modal="false">
      <MenuAnchor as="div" class="inline-flex items-center gap-2">
        <button type="button" class="demo-btn" @click="open = !open">
          {{ open ? 'Close headless menu' : 'Open headless menu' }}
        </button>
      </MenuAnchor>

      <MenuPortal>
        <MenuContent
          :side-offset="6"
          align="start"
          class="z-50 min-w-52 rounded-xl border border-border bg-bg-elevated p-1 shadow-xl outline-none"
        >
          <MenuLabel class="px-2.5 py-1 text-xs font-medium text-fg-subtle">
            Canvas actions
          </MenuLabel>

          <MenuItem :class="itemClass" @select="lastPicked = 'Duplicate'; open = false">
            <span>Duplicate selection</span>
            <span class="font-mono text-xs opacity-70">⌘D</span>
          </MenuItem>
          <MenuItem :class="itemClass" @select="lastPicked = 'Group'; open = false">
            <span>Group layers</span>
            <span class="font-mono text-xs opacity-70">⌘G</span>
          </MenuItem>

          <MenuSeparator class="my-1 h-px bg-border" />

          <MenuCheckboxItem
            v-model:checked="snapToGrid"
            class="relative flex cursor-default select-none items-center rounded-md py-1.5 pl-7 pr-2.5 text-sm text-fg outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-fg"
          >
            <MenuItemIndicator class="absolute left-2 inline-flex text-current">
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </MenuItemIndicator>
            Snap to grid
          </MenuCheckboxItem>
        </MenuContent>
      </MenuPortal>
    </MenuRoot>

    <p class="text-xs text-fg-muted">
      Picked: <span class="font-medium text-fg">{{ lastPicked }}</span>
      · Snap: <span class="font-medium text-fg">{{ snapToGrid ? 'on' : 'off' }}</span>
    </p>
  </div>
</template>

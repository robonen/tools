<script setup lang="ts">
import { ref } from 'vue';
import {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuItemIndicator,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@robonen/primitives';

const open = ref(false);
const showStatusBar = ref(true);
const showActivityBar = ref(false);
const theme = ref('system');
const lastAction = ref('');

const itemClass = 'group flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm text-fg outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-fg data-[disabled]:pointer-events-none data-[disabled]:opacity-50';
const checkItemClass = `${itemClass} pl-7 relative`;

function run(action: string) {
  lastAction.value = action;
}
</script>

<template>
  <div class="flex flex-col items-start gap-3 text-fg">
    <DropdownMenuRoot v-model:open="open">
      <DropdownMenuTrigger
        class="group inline-flex items-center gap-2 rounded-lg border border-border bg-bg-elevated px-3 py-1.5 text-sm font-medium text-fg transition-colors hover:bg-bg-inset focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-bg-inset cursor-pointer"
      >
        Options
        <svg
          class="size-4 text-fg-muted transition-transform duration-150 group-data-[state=open]:rotate-180"
          viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </DropdownMenuTrigger>

      <DropdownMenuPortal>
        <DropdownMenuContent
          :side-offset="6"
          align="start"
          class="z-50 min-w-56 rounded-xl border border-border bg-bg-elevated p-1 shadow-xl"
        >
          <DropdownMenuLabel class="px-2 py-1.5 text-xs font-medium text-fg-subtle">
            My account
          </DropdownMenuLabel>

          <DropdownMenuItem :class="itemClass" @select="run('Profile')">
            <svg class="size-4 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" />
            </svg>
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem :class="itemClass" @select="run('Settings')">
            <svg class="size-4 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            Settings
          </DropdownMenuItem>

          <DropdownMenuSeparator class="my-1 h-px bg-border" />

          <DropdownMenuLabel class="px-2 py-1.5 text-xs font-medium text-fg-subtle">
            View
          </DropdownMenuLabel>

          <DropdownMenuCheckboxItem v-model:checked="showStatusBar" :class="checkItemClass">
            <DropdownMenuItemIndicator class="absolute left-2 inline-flex text-current">
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </DropdownMenuItemIndicator>
            Status bar
          </DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem v-model:checked="showActivityBar" :class="checkItemClass">
            <DropdownMenuItemIndicator class="absolute left-2 inline-flex text-current">
              <svg class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M20 6 9 17l-5-5" />
              </svg>
            </DropdownMenuItemIndicator>
            Activity bar
          </DropdownMenuCheckboxItem>

          <DropdownMenuSeparator class="my-1 h-px bg-border" />

          <DropdownMenuLabel class="px-2 py-1.5 text-xs font-medium text-fg-subtle">
            Theme
          </DropdownMenuLabel>

          <DropdownMenuRadioGroup v-model="theme">
            <DropdownMenuRadioItem v-for="opt in (['light', 'dark', 'system'] as const)" :key="opt" :value="opt" :class="checkItemClass">
              <DropdownMenuItemIndicator class="absolute left-2.5 inline-flex items-center text-current">
                <span class="size-1.5 rounded-full bg-current" aria-hidden="true" />
              </DropdownMenuItemIndicator>
              <span class="capitalize">{{ opt }}</span>
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>

          <DropdownMenuSeparator class="my-1 h-px bg-border" />

          <DropdownMenuItem
            class="group flex cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm text-red-600 outline-none data-[highlighted]:bg-red-600 data-[highlighted]:text-white dark:text-red-400"
            @select="run('Sign out')"
          >
            <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>

    <p class="text-xs text-fg-muted">
      Theme: <span class="font-medium text-fg">{{ theme }}</span>
      &middot; Status bar: <span class="font-medium text-fg">{{ showStatusBar ? 'on' : 'off' }}</span>
      &middot; Activity bar: <span class="font-medium text-fg">{{ showActivityBar ? 'on' : 'off' }}</span>
      <template v-if="lastAction">
        &middot; Last action: <span class="font-medium text-fg">{{ lastAction }}</span>
      </template>
    </p>
  </div>
</template>

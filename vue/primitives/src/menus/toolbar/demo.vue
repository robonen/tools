<script setup lang="ts">
import {
  ToolbarButton,
  ToolbarLink,
  ToolbarRoot,
  ToolbarSeparator,
  ToolbarToggleGroup,
  ToolbarToggleItem,
} from '@robonen/primitives';
import { ref } from 'vue';

const marks = ref<string[]>(['bold']);
const align = ref<string | undefined>('left');
const saved = ref(false);

const itemClass = 'grid h-8 w-8 place-items-center rounded-md text-fg-muted outline-none transition-colors hover:bg-bg-subtle hover:text-fg focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-accent data-[state=on]:text-accent-fg data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40 cursor-pointer';
</script>

<template>
  <div class="demo-card flex w-full max-w-md flex-col gap-3 p-4 text-fg">
    <ToolbarRoot
      class="flex w-fit flex-wrap items-center gap-1 rounded-lg border border-border bg-bg-inset p-1"
      aria-label="Text formatting"
    >
      <ToolbarToggleGroup v-model="marks" multiple aria-label="Text style" class="flex items-center gap-1">
        <ToolbarToggleItem value="bold" aria-label="Bold" :class="itemClass">
          <span class="font-serif text-sm font-bold leading-none" aria-hidden="true">B</span>
        </ToolbarToggleItem>
        <ToolbarToggleItem value="italic" aria-label="Italic" :class="itemClass">
          <span class="font-serif text-sm italic leading-none" aria-hidden="true">I</span>
        </ToolbarToggleItem>
        <ToolbarToggleItem value="underline" aria-label="Underline" :class="itemClass">
          <span class="font-serif text-sm underline leading-none" aria-hidden="true">U</span>
        </ToolbarToggleItem>
      </ToolbarToggleGroup>

      <ToolbarSeparator class="mx-1 h-5 w-px bg-border" />

      <ToolbarToggleGroup v-model="align" aria-label="Text alignment" class="flex items-center gap-1">
        <ToolbarToggleItem value="left" aria-label="Align left" :class="itemClass">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="14" y2="12" /><line x1="4" y1="18" x2="18" y2="18" />
          </svg>
        </ToolbarToggleItem>
        <ToolbarToggleItem value="center" aria-label="Align center" :class="itemClass">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6" /><line x1="7" y1="12" x2="17" y2="12" /><line x1="5" y1="18" x2="19" y2="18" />
          </svg>
        </ToolbarToggleItem>
        <ToolbarToggleItem value="right" aria-label="Align right" :class="itemClass">
          <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <line x1="4" y1="6" x2="20" y2="6" /><line x1="10" y1="12" x2="20" y2="12" /><line x1="6" y1="18" x2="20" y2="18" />
          </svg>
        </ToolbarToggleItem>
      </ToolbarToggleGroup>

      <ToolbarSeparator class="mx-1 h-5 w-px bg-border" />

      <ToolbarButton
        aria-label="Save"
        :class="itemClass"
        @click="saved = true"
      >
        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
        </svg>
      </ToolbarButton>

      <ToolbarButton
        aria-label="Delete"
        disabled
        :class="itemClass"
      >
        <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      </ToolbarButton>

      <ToolbarLink
        href="#formatting-help"
        class="ml-1 rounded-md px-2 py-1 text-xs font-medium text-fg-muted outline-none transition-colors hover:bg-bg-subtle hover:text-fg focus-visible:ring-2 focus-visible:ring-ring"
        @click.prevent
      >
        Help
      </ToolbarLink>
    </ToolbarRoot>

    <p
      class="rounded-lg border border-border bg-bg-subtle px-3 py-4 text-sm"
      :class="[
        { 'font-bold': marks.includes('bold') },
        { 'italic': marks.includes('italic') },
        { 'underline': marks.includes('underline') },
        align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left',
      ]"
    >
      Tab into the toolbar, then use the arrow keys to move between controls.
      <span v-if="saved" class="ml-1 text-xs text-fg-muted">(Saved)</span>
    </p>
  </div>
</template>

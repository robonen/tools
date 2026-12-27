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

const alignments = [
  { value: 'left', label: 'Align left', icon: 'i-ph-text-align-left' },
  { value: 'center', label: 'Align center', icon: 'i-ph-text-align-center' },
  { value: 'right', label: 'Align right', icon: 'i-ph-text-align-right' },
];

const itemClass = 'grid h-8 w-8 place-items-center rounded-md text-fg-muted outline-none transition-colors hover:bg-bg-subtle focus-visible:ring-2 focus-visible:ring-ring data-[state=on]:bg-accent data-[state=on]:text-accent-fg data-[disabled]:cursor-not-allowed data-[disabled]:opacity-40';
</script>

<template>
  <div class="demo-card flex w-full max-w-md flex-col gap-3 p-4 text-fg">
    <ToolbarRoot
      class="flex w-fit items-center gap-1 rounded-lg border border-border bg-bg-inset p-1"
      aria-label="Text formatting"
    >
      <ToolbarToggleGroup v-model="marks" multiple aria-label="Text style" class="flex items-center gap-1">
        <ToolbarToggleItem value="bold" aria-label="Bold" :class="itemClass">
          <span class="i-ph-text-b-bold h-4 w-4" aria-hidden="true" />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="italic" aria-label="Italic" :class="itemClass">
          <span class="i-ph-text-italic h-4 w-4" aria-hidden="true" />
        </ToolbarToggleItem>
        <ToolbarToggleItem value="underline" aria-label="Underline" :class="itemClass">
          <span class="i-ph-text-underline h-4 w-4" aria-hidden="true" />
        </ToolbarToggleItem>
      </ToolbarToggleGroup>

      <ToolbarSeparator class="mx-1 h-5 w-px bg-border" />

      <ToolbarToggleGroup v-model="align" aria-label="Text alignment" class="flex items-center gap-1">
        <ToolbarToggleItem
          v-for="a in alignments"
          :key="a.value"
          :value="a.value"
          :aria-label="a.label"
          :class="itemClass"
        >
          <span :class="a.icon" class="h-4 w-4" aria-hidden="true" />
        </ToolbarToggleItem>
      </ToolbarToggleGroup>

      <ToolbarSeparator class="mx-1 h-5 w-px bg-border" />

      <ToolbarButton
        aria-label="Save"
        :class="itemClass"
        @click="saved = true"
      >
        <span class="i-ph-floppy-disk h-4 w-4" aria-hidden="true" />
      </ToolbarButton>

      <ToolbarButton
        aria-label="Delete"
        disabled
        :class="itemClass"
      >
        <span class="i-ph-trash h-4 w-4" aria-hidden="true" />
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

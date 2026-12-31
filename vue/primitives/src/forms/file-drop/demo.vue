<script setup lang="ts">
import { ref } from 'vue';
import { FileDropClear, FileDropDropzone, FileDropRoot } from './index';

const files = ref<File[]>([]);

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
</script>

<template>
  <FileDropRoot
    v-model="files"
    accept="image/*,.pdf"
    :max-files="5"
    :max-size="5 * 1024 * 1024"
    class="demo-card w-full max-w-md space-y-3 p-5 text-fg"
    v-slot="{ files: list, rejected, isDragging, removeFile }"
  >
    <FileDropDropzone
      class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-bg p-6 text-center text-sm transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[dragging]:border-accent data-[dragging]:bg-accent-subtle/40"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
        class="mb-2 text-fg-subtle"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" />
      </svg>
      <span class="font-medium text-fg">{{ isDragging ? 'Drop files here' : 'Drop images or PDFs, or click to browse' }}</span>
      <span class="mt-1 text-xs text-fg-subtle">Up to 5 files · 5 MB max each</span>
    </FileDropDropzone>

    <div v-if="list.length > 0" class="space-y-1.5">
      <div
        v-for="(file, i) in list"
        :key="`${file.name}-${i}`"
        class="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg-subtle px-3 py-2 text-xs"
      >
        <span class="truncate font-mono text-fg">{{ file.name }}</span>
        <div class="flex shrink-0 items-center gap-2.5">
          <span class="font-mono text-fg-subtle tabular-nums">{{ formatBytes(file.size) }}</span>
          <button type="button" class="cursor-pointer font-medium text-red-600 hover:underline dark:text-red-400" @click="removeFile(i)">
            Remove
          </button>
        </div>
      </div>
      <FileDropClear class="demo-btn px-2.5 py-1 text-xs">
        Clear all
      </FileDropClear>
    </div>

    <div v-if="rejected.length > 0" class="text-xs font-medium text-red-600 dark:text-red-400">
      Rejected {{ rejected.length }} file(s)
    </div>
  </FileDropRoot>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { TagGroupItem, TagGroupList, TagGroupRemove, TagGroupRoot } from './index';

const initialTags = ['Vue', 'Vapor', 'TypeScript', 'Headless', 'ARIA'];
const tags = ref([...initialTags]);
const selected = ref<string[]>(['Vue', 'Vapor']);

function onRemove(key: string) {
  tags.value = tags.value.filter(t => t !== key);
}

function restore() {
  tags.value = [...initialTags];
}
</script>

<template>
  <TagGroupRoot
    v-model="selected"
    selection-mode="multiple"
    class="demo-card w-full max-w-md space-y-3 p-5 text-fg"
    @remove="onRemove"
  >
    <div class="flex items-center justify-between gap-2">
      <span class="demo-label">Stack tags</span>
      <button
        v-if="tags.length < initialTags.length"
        type="button"
        class="font-mono text-xs text-accent-text hover:underline cursor-pointer"
        @click="restore"
      >
        Restore all
      </button>
    </div>

    <TagGroupList aria-label="Frameworks" class="flex flex-wrap gap-1.5">
      <TagGroupItem
        v-for="tag in tags"
        :key="tag"
        :value="tag"
        class="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-bg px-3 py-1 text-xs font-medium text-fg outline-none transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring data-[state=selected]:border-accent data-[state=selected]:bg-accent-subtle data-[state=selected]:text-accent-text"
      >
        <span>{{ tag }}</span>
        <TagGroupRemove class="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-bg-inset hover:text-fg">
          ×
        </TagGroupRemove>
      </TagGroupItem>
    </TagGroupList>

    <div class="flex items-center justify-between border-t border-border pt-2.5 font-mono text-xs text-fg-muted">
      <span>Selected: {{ selected.join(', ') || 'none' }}</span>
      <span class="text-fg-subtle">Del removes</span>
    </div>
  </TagGroupRoot>
</template>

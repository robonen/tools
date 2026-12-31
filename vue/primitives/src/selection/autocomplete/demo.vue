<script setup lang="ts">
import { ref } from 'vue';
import {
  AutocompleteClear,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteRoot,
} from './index';

const value = ref('');
const items = ref(['TypeScript', 'Vue 3.6 Vapor', 'Rolldown', 'Vitest', 'Playwright', 'Tailwind CSS']);

function onCreate(val: string) {
  if (!items.value.includes(val))
    items.value = [...items.value, val];
}
</script>

<template>
  <div class="demo-card w-full max-w-sm space-y-3 p-5 text-fg">
    <span class="demo-label">Technology (creatable)</span>

    <AutocompleteRoot
      v-model="value"
      :options="items"
      creatable
      class="relative"
      @create="onCreate"
      v-slot="{ options, canCreate, create }"
    >
      <div class="flex items-center rounded-lg border border-border bg-bg px-3 py-2 focus-within:border-accent focus-within:ring-2 focus-within:ring-ring">
        <AutocompleteInput
          aria-label="Technology"
          placeholder="Search or create..."
          class="w-full bg-transparent text-sm text-fg placeholder:text-fg-subtle outline-none"
        />
        <AutocompleteClear class="rounded px-1.5 py-0.5 text-xs text-fg-muted hover:bg-bg-inset hover:text-fg disabled:opacity-30">
          ×
        </AutocompleteClear>
      </div>

      <AutocompleteContent class="z-50 mt-1.5 max-h-52 w-full overflow-auto rounded-xl border border-border bg-bg-elevated p-1.5 text-fg shadow-xl">
        <AutocompleteItem
          v-for="(opt, idx) in options"
          :key="opt.value"
          :option="opt"
          :index="idx"
          class="cursor-pointer rounded-md px-2.5 py-1.5 text-sm text-fg transition-colors data-[highlighted]:bg-accent-subtle data-[highlighted]:text-accent-text data-[state=selected]:font-semibold"
        />
        <div
          v-if="canCreate"
          role="option"
          aria-selected="false"
          class="w-full cursor-pointer rounded-md px-2.5 py-1.5 text-left font-mono text-xs text-accent-text hover:bg-accent-subtle"
          @mousedown.prevent
          @click="create()"
        >
          + Create "{{ value }}"
        </div>
      </AutocompleteContent>
    </AutocompleteRoot>

    <div class="flex items-center justify-between font-mono text-xs text-fg-muted">
      <span>Value: {{ value || 'empty' }}</span>
      <span class="text-fg-subtle">{{ items.length }} options</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { ColorSwatch } from '../color-swatch';
import { ColorSwatchPickerItem, ColorSwatchPickerRoot } from './index';

const selected = ref('#e05d28');
const palette = ['#e05d28', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'];
</script>

<template>
  <div class="demo-card flex flex-col gap-3 p-4 text-fg">
    <div class="flex items-center justify-between gap-4">
      <span class="demo-label">Accent palette</span>
      <div class="flex items-center gap-1.5 font-mono text-xs text-fg-muted">
        <ColorSwatch :value="selected" class="h-3.5 w-3.5 rounded border border-border" />
        <span>{{ selected }}</span>
      </div>
    </div>

    <ColorSwatchPickerRoot v-model="selected" aria-label="Accent color" class="flex flex-wrap gap-2">
      <ColorSwatchPickerItem
        v-for="color in palette"
        :key="color"
        :value="color"
        class="h-8 w-8 cursor-pointer rounded-lg border border-border outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring data-[state=checked]:ring-2 data-[state=checked]:ring-fg data-[state=checked]:ring-offset-2 data-[state=checked]:ring-offset-bg-elevated"
      />
    </ColorSwatchPickerRoot>
  </div>
</template>

<script setup lang="ts">
import type { Side } from '@robonen/primitives';
import { PopperAnchor, PopperArrow, PopperContent, PopperRoot } from '@robonen/primitives';
import { ref } from 'vue';

const open = ref(true);
const side = ref<Side>('top');
const sides: Side[] = ['top', 'right', 'bottom', 'left'];
</script>

<template>
  <div class="flex w-full max-w-md flex-col items-center gap-6 py-6 text-fg">
    <div class="flex flex-wrap items-center justify-center gap-1.5">
      <button
        v-for="s in sides"
        :key="s"
        type="button"
        class="rounded-lg border px-2.5 py-1 font-mono text-xs transition-colors cursor-pointer"
        :class="side === s ? 'border-transparent bg-accent text-accent-fg font-medium' : 'border-border bg-bg-elevated text-fg-muted hover:text-fg'"
        @click="side = s; open = true"
      >
        {{ s }}
      </button>

      <button type="button" class="demo-btn ml-2 text-xs py-1 px-2.5" @click="open = !open">
        {{ open ? 'Hide' : 'Show' }}
      </button>
    </div>

    <div class="my-4 flex items-center justify-center">
      <PopperRoot>
        <PopperAnchor as="div" class="rounded-xl border border-dashed border-border-strong bg-bg-subtle px-5 py-3 text-xs font-medium text-fg">
          Anchor element
        </PopperAnchor>

        <PopperContent
          v-if="open"
          :side="side"
          :side-offset="8"
          position-strategy="fixed"
          class="z-40 rounded-lg border border-border-strong bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg shadow-md"
        >
          Placed on `{{ side }}`
          <PopperArrow :width="10" :height="5" class="fill-accent" />
        </PopperContent>
      </PopperRoot>
    </div>
  </div>
</template>

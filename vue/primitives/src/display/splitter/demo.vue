<script setup lang="ts">
import { ref } from 'vue';
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from './index';

const layout = ref([32, 68]);
</script>

<template>
  <div class="demo-card w-full max-w-2xl space-y-3 p-4 text-fg">
    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
      <span class="text-fg-muted">Drag dividers or focus &amp; press Arrow keys / Enter to collapse</span>
      <span class="demo-badge font-mono tabular-nums">{{ layout.map(n => `${Math.round(n)}%`).join(' / ') }}</span>
    </div>

    <div class="h-56 overflow-hidden rounded-lg border border-border bg-bg-subtle">
      <SplitterGroup v-model:layout="layout" direction="horizontal">
        <SplitterPanel :default-size="32" :min-size="18" collapsible :collapsed-size="0">
          <template #default="{ isCollapsed, size }">
            <div class="flex h-full flex-col justify-between bg-bg-elevated p-3">
              <div class="demo-label">Explorer</div>
              <div class="font-mono text-xs text-fg-muted tabular-nums">
                {{ isCollapsed ? 'Collapsed' : `${Math.round(size)}%` }}
              </div>
            </div>
          </template>
        </SplitterPanel>

        <SplitterResizeHandle
          aria-label="Resize sidebar and workspace"
          class="group relative flex w-2 shrink-0 cursor-col-resize items-center justify-center bg-bg-inset transition-colors hover:bg-accent-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[resize-handle-state=drag]:bg-accent-subtle"
        >
          <span class="h-8 w-1 rounded-full bg-border-strong transition-colors group-hover:bg-accent group-data-[resize-handle-state=drag]:bg-accent" />
        </SplitterResizeHandle>

        <SplitterPanel :default-size="68" :min-size="30">
          <SplitterGroup direction="vertical">
            <SplitterPanel :default-size="65" :min-size="25">
              <div class="flex h-full flex-col justify-between bg-bg-elevated p-3">
                <span class="demo-label">Editor Workspace</span>
                <code class="font-mono text-xs text-fg-subtle">export const ready = true;</code>
              </div>
            </SplitterPanel>

            <SplitterResizeHandle
              aria-label="Resize editor and console"
              class="group relative flex h-2 shrink-0 cursor-row-resize items-center justify-center bg-bg-inset transition-colors hover:bg-accent-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[resize-handle-state=drag]:bg-accent-subtle"
            >
              <span class="h-1 w-8 rounded-full bg-border-strong transition-colors group-hover:bg-accent group-data-[resize-handle-state=drag]:bg-accent" />
            </SplitterResizeHandle>

            <SplitterPanel :default-size="35" :min-size="15">
              <div class="flex h-full items-center justify-between bg-bg-subtle px-3 font-mono text-xs text-fg-muted">
                <span>❯ Output Console</span>
                <span class="text-emerald-600 dark:text-emerald-400">0 errors</span>
              </div>
            </SplitterPanel>
          </SplitterGroup>
        </SplitterPanel>
      </SplitterGroup>
    </div>
  </div>
</template>

<script setup lang="ts">
type ToolName = 'recommend_for_task' | 'search_docs' | 'get_doc' | 'get_docs' | 'get_package' | 'list_packages';

const selectedTool = ref<ToolName>('recommend_for_task');
const taskInput = ref('virtualized carousel with keyboard navigation and dark mode');
const searchQuery = ref('modal dialog');
const searchPkg = ref('');
const searchVaporOnly = ref(false);
const docPkg = ref('primitives');
const docName = ref('DialogRoot');
const docSection = ref<'full' | 'overview' | 'parts' | 'composables' | 'demo'>('overview');
const batchRefs = ref('primitives/carousel, vue/use-form, verify/verify-machine');
const pkgSlug = ref('primitives');
const pkgCategory = ref('overlays');
const pkgCompact = ref(false);

const loading = ref(false);
const resultText = ref('');
const isError = ref(false);
const latencyMs = ref<number | null>(null);
const responseBytes = ref<number | null>(null);
const copiedOutput = ref(false);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

const toolPresets: Array<{ label: string; tool: ToolName; apply: () => void }> = [
  {
    label: 'Task: carousel',
    tool: 'recommend_for_task',
    apply: () => {
      selectedTool.value = 'recommend_for_task';
      taskInput.value = 'virtualized carousel with keyboard navigation and dark mode';
    },
  },
  {
    label: 'Synonym: "modal"',
    tool: 'search_docs',
    apply: () => {
      selectedTool.value = 'search_docs';
      searchQuery.value = 'modal';
      searchPkg.value = 'primitives';
      searchVaporOnly.value = true;
    },
  },
  {
    label: 'Part: DialogRoot',
    tool: 'get_doc',
    apply: () => {
      selectedTool.value = 'get_doc';
      docPkg.value = 'primitives';
      docName.value = 'DialogRoot';
      docSection.value = 'composables';
    },
  },
  {
    label: 'Batch: 3 docs',
    tool: 'get_docs',
    apply: () => {
      selectedTool.value = 'get_docs';
      batchRefs.value = 'primitives/carousel, vue/use-form, verify/verify-machine';
      docSection.value = 'overview';
    },
  },
];

function buildArguments(): Record<string, unknown> {
  switch (selectedTool.value) {
    case 'list_packages':
      return {};
    case 'recommend_for_task':
      return { task: taskInput.value.trim() || 'modal dialog' };
    case 'search_docs':
      return {
        query: searchQuery.value.trim() || 'dialog',
        ...(searchPkg.value ? { package: searchPkg.value } : {}),
        ...(searchVaporOnly.value ? { vaporOnly: true } : {}),
        limit: 10,
      };
    case 'get_doc':
      return {
        package: docPkg.value.trim() || 'primitives',
        name: docName.value.trim() || 'dialog',
        section: docSection.value,
      };
    case 'get_docs':
      return {
        refs: batchRefs.value.split(',').map(s => s.trim()).filter(Boolean).slice(0, 10),
        section: docSection.value,
      };
    case 'get_package':
      return {
        slug: pkgSlug.value.trim() || 'primitives',
        ...(pkgCategory.value.trim() ? { category: pkgCategory.value.trim() } : {}),
        compact: pkgCompact.value,
      };
  }
}

async function runTool() {
  loading.value = true;
  isError.value = false;
  const started = performance.now();
  try {
    const res = await fetch('/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        method: 'tools/call',
        params: {
          name: selectedTool.value,
          arguments: buildArguments(),
        },
      }),
    });

    latencyMs.value = Math.round(performance.now() - started);
    const json = await res.json() as {
      result?: { content?: Array<{ type: string; text?: string }>; isError?: boolean };
      error?: { message?: string };
    };

    if (json.error) {
      isError.value = true;
      resultText.value = `JSON-RPC error: ${json.error.message ?? 'Unknown error'}`;
      responseBytes.value = resultText.value.length;
      return;
    }

    const text = (json.result?.content ?? []).map(c => c.text ?? '').join('\n\n');
    isError.value = Boolean(json.result?.isError);
    resultText.value = text || '(empty response)';
    responseBytes.value = new TextEncoder().encode(resultText.value).length;
  }
  catch (err) {
    isError.value = true;
    latencyMs.value = Math.round(performance.now() - started);
    resultText.value = `Request failed: ${err instanceof Error ? err.message : String(err)}`;
    responseBytes.value = resultText.value.length;
  }
  finally {
    loading.value = false;
  }
}

function applyPresetAndRun(preset: typeof toolPresets[number]) {
  preset.apply();
  void runTool();
}

async function copyResult() {
  if (!resultText.value) return;
  try {
    await navigator.clipboard.writeText(resultText.value);
    copiedOutput.value = true;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedOutput.value = false;
    }, 1500);
  }
  catch { /* clipboard unavailable */ }
}

onMounted(() => {
  void runTool();
});

onUnmounted(() => clearTimeout(copyTimer));
</script>

<template>
  <div class="rounded-xl border border-border bg-bg-elevated overflow-hidden">
    <!-- Quick presets bar -->
    <div class="flex items-center gap-1.5 px-4 py-2.5 border-b border-border bg-bg-subtle/80 overflow-x-auto">
      <span class="font-mono text-[11px] text-fg-subtle shrink-0 mr-1">presets:</span>
      <button
        v-for="p in toolPresets"
        :key="p.label"
        type="button"
        class="shrink-0 px-2.5 py-1 rounded-lg border border-border bg-bg-elevated text-xs font-mono text-fg-muted hover:text-fg hover:border-border-strong transition-colors cursor-pointer active:scale-[0.97]"
        @click="applyPresetAndRun(p)"
      >
        {{ p.label }}
      </button>
    </div>

    <!-- Controls form -->
    <form class="p-4 border-b border-border space-y-3" @submit.prevent="runTool">
      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <label class="sm:col-span-4 block space-y-1">
          <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">MCP Tool</span>
          <select
            v-model="selectedTool"
            class="w-full h-9 px-2.5 rounded-lg border border-border bg-bg text-sm font-mono text-fg focus:outline-none focus:border-accent"
          >
            <option value="recommend_for_task">recommend_for_task</option>
            <option value="search_docs">search_docs</option>
            <option value="get_doc">get_doc</option>
            <option value="get_docs">get_docs (batch)</option>
            <option value="get_package">get_package</option>
            <option value="list_packages">list_packages</option>
          </select>
        </label>

        <!-- Dynamic inputs per selected tool -->
        <template v-if="selectedTool === 'recommend_for_task'">
          <label class="sm:col-span-6 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Task description</span>
            <input v-model="taskInput" type="text" class="demo-input h-9 py-1 text-sm" placeholder="Describe what you want to build…">
          </label>
        </template>

        <template v-else-if="selectedTool === 'search_docs'">
          <label class="sm:col-span-4 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Query</span>
            <input v-model="searchQuery" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="modal, DialogRoot, useForm…">
          </label>
          <label class="sm:col-span-2 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Package</span>
            <input v-model="searchPkg" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="any">
          </label>
        </template>

        <template v-else-if="selectedTool === 'get_doc'">
          <label class="sm:col-span-2 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Package</span>
            <input v-model="docPkg" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="primitives">
          </label>
          <label class="sm:col-span-2 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Name / Part</span>
            <input v-model="docName" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="DialogRoot">
          </label>
          <label class="sm:col-span-2 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Section</span>
            <select v-model="docSection" class="w-full h-9 px-2 rounded-lg border border-border bg-bg text-xs font-mono text-fg focus:outline-none focus:border-accent">
              <option value="full">full</option>
              <option value="overview">overview</option>
              <option value="parts">parts</option>
              <option value="composables">composables</option>
              <option value="demo">demo</option>
            </select>
          </label>
        </template>

        <template v-else-if="selectedTool === 'get_docs'">
          <label class="sm:col-span-4 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Refs (comma-separated)</span>
            <input v-model="batchRefs" type="text" class="demo-input h-9 py-1 font-mono text-xs">
          </label>
          <label class="sm:col-span-2 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Section</span>
            <select v-model="docSection" class="w-full h-9 px-2 rounded-lg border border-border bg-bg text-xs font-mono text-fg focus:outline-none focus:border-accent">
              <option value="overview">overview</option>
              <option value="full">full</option>
              <option value="composables">composables</option>
            </select>
          </label>
        </template>

        <template v-else-if="selectedTool === 'get_package'">
          <label class="sm:col-span-3 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Slug / Alias</span>
            <input v-model="pkgSlug" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="primitives, vue, toolkit…">
          </label>
          <label class="sm:col-span-3 block space-y-1">
            <span class="block font-mono text-[11px] uppercase tracking-wider text-fg-subtle">Category (optional)</span>
            <input v-model="pkgCategory" type="text" class="demo-input h-9 py-1 font-mono text-xs" placeholder="overlays, forms…">
          </label>
        </template>

        <template v-else>
          <div class="sm:col-span-6 text-xs text-fg-subtle pb-2 font-mono">
            No arguments required — lists all 13 packages with routing hints.
          </div>
        </template>

        <div class="sm:col-span-2">
          <button
            type="submit"
            :disabled="loading"
            class="w-full h-9 px-3 rounded-lg bg-accent text-accent-fg font-mono text-xs font-semibold whitespace-nowrap hover:bg-accent-hover disabled:opacity-50 transition-[background-color,transform] duration-150 cursor-pointer active:scale-[0.97]"
          >
            {{ loading ? 'Running…' : 'Run tool' }}
          </button>
        </div>
      </div>

      <!-- Optional checkboxes -->
      <div v-if="selectedTool === 'search_docs'" class="flex items-center gap-4 text-xs text-fg-muted">
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input v-model="searchVaporOnly" type="checkbox" class="rounded">
          <span>Vue 3.6 Vapor only</span>
        </label>
      </div>
      <div v-else-if="selectedTool === 'get_package'" class="flex items-center gap-4 text-xs text-fg-muted">
        <label class="inline-flex items-center gap-1.5 cursor-pointer">
          <input v-model="pkgCompact" type="checkbox" class="rounded">
          <span>Compact category summary</span>
        </label>
      </div>
    </form>

    <!-- Live response viewer -->
    <div class="bg-bg-subtle">
      <div class="flex items-center justify-between gap-2 px-4 h-9 border-b border-border font-mono text-[11px] text-fg-subtle">
        <div class="flex items-center gap-2.5">
          <span :class="['font-medium', isError ? 'text-red-500' : 'text-accent-text']">
            {{ isError ? 'error' : '200 OK · text/markdown' }}
          </span>
          <span v-if="latencyMs !== null" class="tabular-nums">{{ latencyMs }} ms</span>
          <span v-if="responseBytes !== null" class="tabular-nums">· {{ (responseBytes / 1024).toFixed(1) }} KB (~{{ Math.ceil(responseBytes / 4) }} tokens)</span>
        </div>

        <button
          v-if="resultText"
          type="button"
          class="text-fg-muted hover:text-fg transition-colors cursor-pointer"
          @click="copyResult"
        >
          {{ copiedOutput ? 'Copied' : 'Copy output' }}
        </button>
      </div>

      <pre class="p-4 m-0 max-h-96 overflow-auto font-mono text-[12px] leading-relaxed text-fg whitespace-pre-wrap">{{ resultText || 'Click "Run POST /mcp" to invoke the live MCP server.' }}</pre>
    </div>
  </div>
</template>

<script setup lang="ts">
useHead({
  title: 'MCP Server — @robonen/tools',
  meta: [
    {
      name: 'description',
      content: 'Connect Antigravity, Claude Code, Codex, Cursor or VS Code to the @robonen/tools MCP server.',
    },
  ],
});

const toc = [
  { id: 'setup', text: 'Setup', depth: 2 },
  { id: 'tools', text: 'Tools', depth: 2 },
  { id: 'playground', text: 'Playground', depth: 2 },
  { id: 'llms-txt', text: 'Markdown', depth: 2 },
];

type ClientId = 'antigravity' | 'claude' | 'codex' | 'cursor' | 'vscode';

interface ClientCard {
  id: ClientId;
  name: string;
  dot: string;
  path: string;
  code: string;
  lang: string;
}

const clients: ClientCard[] = [
  {
    id: 'antigravity',
    name: 'Antigravity',
    dot: '#38bdf8',
    path: '~/.gemini/config/mcp_config.json',
    lang: 'json',
    code: `{
  "mcpServers": {
    "robonen-docs": {
      "serverUrl": "http://localhost:3000/mcp"
    }
  }
}`,
  },
  {
    id: 'claude',
    name: 'Claude Code',
    dot: '#fb923c',
    path: '.mcp.json',
    lang: 'bash',
    code: `claude mcp add --transport http robonen-docs http://localhost:3000/mcp`,
  },
  {
    id: 'codex',
    name: 'Codex',
    dot: '#a78bfa',
    path: '~/.codex/config.toml',
    lang: 'bash',
    code: `[mcp_servers.robonen-docs]
url = "http://localhost:3000/mcp"`,
  },
  {
    id: 'cursor',
    name: 'Cursor',
    dot: '#34d399',
    path: '.cursor/mcp.json',
    lang: 'json',
    code: `{
  "mcpServers": {
    "robonen-docs": {
      "url": "http://localhost:3000/mcp"
    }
  }
}`,
  },
  {
    id: 'vscode',
    name: 'VS Code',
    dot: '#60a5fa',
    path: '.vscode/mcp.json',
    lang: 'json',
    code: `{
  "servers": {
    "robonen-docs": {
      "type": "http",
      "url": "http://localhost:3000/mcp"
    }
  }
}`,
  },
];

const activeClientId = ref<ClientId>('antigravity');
const activeClient = computed(() => clients.find(c => c.id === activeClientId.value) ?? clients[0]!);

const { highlight } = useShiki();
const highlightedClient = ref('');

async function renderClientCode() {
  highlightedClient.value = await highlight(activeClient.value.code, activeClient.value.lang);
}

onMounted(renderClientCode);
watch(activeClientId, renderClientCode);

const tools = [
  { name: 'recommend_for_task', args: 'task, packages?, limit?', desc: 'Goal → shortlist with imports.' },
  { name: 'search_docs', args: 'query, package?, kind?, vaporOnly?', desc: 'Synonyms, parts & composables search.' },
  { name: 'get_docs', args: 'refs[], section?', desc: 'Batch-fetch up to 10 docs.' },
  { name: 'get_doc', args: 'package, name, section?', desc: 'Full API, SFC, Vapor & L2 reference.' },
  { name: 'get_package', args: 'slug, category?, compact?', desc: 'Package contents & aliases.' },
  { name: 'list_packages', args: '—', desc: 'Map of all 13 packages.' },
];

const copiedKey = ref<string | null>(null);
let copyTimer: ReturnType<typeof setTimeout> | undefined;

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text);
    copiedKey.value = key;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copiedKey.value = null;
    }, 1600);
  }
  catch { /* clipboard unavailable */ }
}

const pageMarkdown = computed(() => [
  '# @robonen/tools MCP Server',
  '',
  'Streamable HTTP MCP endpoint at `POST http://localhost:3000/mcp`.',
  '',
  '## Setup',
  '',
  '```bash',
  'pnpm docs:dev',
  '```',
  '',
  ...clients.flatMap(c => [
    `### ${c.name} (\`${c.path}\`)`,
    '',
    `\`\`\`${c.lang}`,
    c.code,
    '```',
    '',
  ]),
  '## Tools',
  '',
  ...tools.map(t => `- \`${t.name}(${t.args})\` — ${t.desc}`),
  '',
  '## Markdown endpoints',
  '',
  '- `GET /llms.txt`',
  '- `GET /md/<package>`',
  '- `GET /md/<package>/<slug>`',
].join('\n'));

onUnmounted(() => clearTimeout(copyTimer));
</script>

<template>
  <div class="xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-12">
    <article class="min-w-0 max-w-3xl">
      <div class="flex items-center justify-between gap-3 flex-wrap mb-5">
        <nav class="flex items-center gap-1.5 font-mono text-[13px] text-fg-subtle">
          <NuxtLink to="/" class="hover:text-fg transition-colors">Get Started</NuxtLink>
          <span>/</span>
          <span class="text-fg">MCP Server</span>
        </nav>

        <DocsCopyMarkdown :raw-markdown="pageMarkdown" />
      </div>

      <header class="pb-7 border-b border-border">
        <h1 class="text-3xl font-bold tracking-tight text-fg">
          MCP Server
        </h1>
        <p class="mt-2 text-[15px] text-fg-muted">
          Built-in Streamable HTTP endpoint at <code class="font-mono text-xs px-1.5 py-0.5 rounded bg-bg-inset border border-border text-fg">POST /mcp</code>.
        </p>
      </header>

      <!-- Setup -->
      <section id="setup" class="mt-11 scroll-mt-20">
        <h2 class="text-xl font-bold tracking-tight text-fg mb-3">
          Setup
        </h2>

        <div class="mb-4">
          <DocsCode code="pnpm docs:dev" lang="bash" />
        </div>

        <div class="rounded-xl border border-border bg-bg-subtle overflow-hidden">
          <div class="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-bg-elevated/60 overflow-x-auto">
            <div class="flex items-center gap-1" role="tablist" aria-label="MCP client">
              <button
                v-for="client in clients"
                :key="client.id"
                type="button"
                role="tab"
                :aria-selected="activeClientId === client.id"
                :class="[
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0',
                  activeClientId === client.id
                    ? 'bg-accent-subtle text-fg border border-border-strong'
                    : 'text-fg-muted hover:text-fg border border-transparent',
                ]"
                @click="activeClientId = client.id"
              >
                <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: client.dot }" />
                {{ client.name }}
              </button>
            </div>

            <button
              type="button"
              class="shrink-0 px-2.5 py-1 rounded-lg border border-border bg-bg-elevated font-mono text-[11px] text-fg-muted hover:text-fg transition-colors cursor-pointer"
              @click="copyText(`client-${activeClient.id}`, activeClient.code)"
            >
              {{ copiedKey === `client-${activeClient.id}` ? 'Copied' : 'Copy' }}
            </button>
          </div>

          <div
            v-if="highlightedClient"
            class="px-4 py-3.5 text-[12.5px] leading-relaxed bg-bg-elevated overflow-x-auto [&_pre]:m-0 [&_pre]:p-0 [&_pre]:bg-transparent!"
            v-html="highlightedClient"
          />
          <pre v-else class="px-4 py-3.5 m-0 font-mono text-[12.5px] leading-relaxed text-fg overflow-x-auto bg-bg-elevated"><code>{{ activeClient.code }}</code></pre>

          <div class="px-4 py-2 border-t border-border font-mono text-[11px] text-fg-subtle">
            {{ activeClient.path }}
          </div>
        </div>
      </section>

      <!-- Tools -->
      <section id="tools" class="mt-12 scroll-mt-20">
        <h2 class="text-xl font-bold tracking-tight text-fg mb-3">
          Tools
        </h2>

        <div class="rounded-xl border border-border divide-y divide-border bg-bg-elevated">
          <div v-for="tool in tools" :key="tool.name" class="px-4 py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 sm:gap-4">
            <div class="flex items-baseline gap-2.5 min-w-0 flex-wrap">
              <code class="font-mono text-[13px] font-semibold text-fg">{{ tool.name }}</code>
              <code class="font-mono text-[11px] text-fg-subtle">{{ tool.args }}</code>
            </div>
            <span class="text-[13px] text-fg-muted shrink-0">{{ tool.desc }}</span>
          </div>
        </div>
      </section>

      <!-- Playground -->
      <section id="playground" class="mt-12 scroll-mt-20">
        <h2 class="text-xl font-bold tracking-tight text-fg mb-3">
          Playground
        </h2>

        <ClientOnly>
          <McpPlayground />
        </ClientOnly>
      </section>

      <!-- Markdown -->
      <section id="llms-txt" class="mt-12 scroll-mt-20">
        <h2 class="text-xl font-bold tracking-tight text-fg mb-3">
          Markdown
        </h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href="/llms.txt"
            target="_blank"
            rel="noopener noreferrer"
            class="interactive-card block p-4 rounded-xl border border-border bg-bg-elevated"
          >
            <div class="flex items-center justify-between font-mono text-sm font-semibold text-fg mb-1">
              <span>/llms.txt</span>
              <span class="text-accent-text">↗</span>
            </div>
            <p class="text-xs text-fg-muted m-0">Package index &amp; routing links.</p>
          </a>
          <a
            href="/md/primitives/dialog"
            target="_blank"
            rel="noopener noreferrer"
            class="interactive-card block p-4 rounded-xl border border-border bg-bg-elevated"
          >
            <div class="flex items-center justify-between font-mono text-sm font-semibold text-fg mb-1">
              <span>/md/:package/:slug</span>
              <span class="text-accent-text">↗</span>
            </div>
            <p class="text-xs text-fg-muted m-0">Raw Markdown for any entry.</p>
          </a>
        </div>
      </section>
    </article>

    <aside class="hidden xl:block">
      <div class="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
        <DocsToc :items="toc" />
      </div>
    </aside>
  </div>
</template>

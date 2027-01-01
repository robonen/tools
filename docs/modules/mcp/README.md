# Docs MCP server

An [MCP](https://modelcontextprotocol.io) server that exposes the entire `@robonen/tools`
documentation — API items, 91 headless primitives (SFC + Vue 3.6 Vapor + 328 L2 composables),
guides, and `@robonen/vue-verify` — to any MCP client (Antigravity, Claude Code, Codex, Cursor, VS Code).

Served directly by the Nuxt/Nitro docs server — no separate process. Metadata comes from the same
build-time extractor (`#docs/server-metadata`) that powers the docs site, `/llms.txt`, and `/md/*`.

## Endpoints

| Route | Purpose |
| --- | --- |
| `POST /mcp` (`https://tools.robonen.ru/mcp`) | Stateless Streamable HTTP MCP transport (JSON responses) |
| `GET /get-started/mcp` | Setup guide for all AI clients + live interactive MCP Playground |
| `GET /llms.txt` | Compact `llmstxt.org` manifest with package routing and Markdown URLs |
| `GET /md/:package` | Full package overview in Markdown |
| `GET /md/:package/:slug` | Full item/component/guide documentation in Markdown |

## Tools

| Tool | Arguments | Returns |
| --- | --- | --- |
| `list_packages` | — | All packages grouped by vue / core / configs / infra with "when to use" roles and categories. |
| `search_docs` | `query`, `package?`, `kind?`, `category?`, `vaporOnly?`, `limit?` | Ranked matches with camelCase/kebab splitting, domain synonyms, part/composable alias hits, and soft OR fallback. |
| `recommend_for_task` | `task`, `packages?`, `limit?` | Task-oriented shortlist grouped by package with copy-ready imports and a `get_docs` suggestion. |
| `get_package` | `slug`, `category?`, `compact?` | Package table of contents (supports `@robonen/*` names & aliases like `toolkit` → `vue`). |
| `get_doc` | `package`, `name`, `section?` | Full or section-scoped Markdown (`overview` / `parts` / `composables` / `demo` / `full`); resolves part names (`DialogRoot`) and L2 composables (`useSwitch`). |
| `get_docs` | `refs`, `section?` | Batch-fetch up to 10 `"package/name"` items in a single round-trip. |

## Resources & Prompts

- `robonen-docs://index` — package index and routing table.
- `robonen-docs://llms.txt` — `llmstxt.org` manifest.
- `robonen-docs://{package}/{slug}` — full Markdown for every documented leaf.
- Prompts: `choose-tools-for-task`, `implement-primitive`, `verify-vue-component`.

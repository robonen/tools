/**
 * MCP endpoint, served by the Nuxt 5 / Nitro 3 server itself — no separate process.
 *
 * Speaks the MCP Streamable HTTP transport in stateless mode (one fresh server
 * per request, plain JSON responses) using the Web Standard transport over
 * Nitro 3's native `Request` / `Response`, reusing `createDocsMcpServer` and
 * the build-time `#docs/server-metadata` virtual module.
 *
 * POST /mcp  →  start the dev server (`pnpm docs:dev`) and point your MCP client
 * at http://localhost:3000/mcp.
 */

import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { defineHandler } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import pkg from '../../package.json';
import { createDocsMcpServer } from '../../modules/mcp/create-server';

export default defineHandler(async (event) => {
  const server = createDocsMcpServer(metadata, pkg.version);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // stateless: no session tracking for read-only docs
    enableJsonResponse: true, // return a single JSON response rather than an SSE stream
  });

  await server.connect(transport);
  try {
    return await transport.handleRequest(event.req);
  }
  finally {
    await transport.close();
    await server.close();
  }
});

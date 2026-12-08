import type { Agent, AgentAllow } from './types';

interface ModelContext {
  registerTool: (tool: object, options?: { signal?: AbortSignal }) => unknown;
  unregisterTool?: (name: string) => unknown;
}

function modelContext(): ModelContext | undefined {
  const context = (globalThis.document as { modelContext?: ModelContext } | undefined)?.modelContext
    ?? (globalThis.navigator as { modelContext?: ModelContext } | undefined)?.modelContext;

  return typeof context?.registerTool === 'function' ? context : undefined;
}

/**
 * Gives the agent's tools to the browser's own AI agent through WebMCP
 * (`document.modelContext.registerTool`). Does nothing where the browser has
 * no WebMCP. `allow` is required: every step the browser's agent asks for must
 * pass it, on top of the agent's own `allow`. Returns a function that
 * unregisters the tools.
 */
export function registerTools(agent: Agent, { allow }: { allow: AgentAllow }): () => void {
  if (typeof allow !== 'function')
    throw new TypeError('registerTools needs an `allow` that decides each step.');

  const context = modelContext();
  const controller = new AbortController();

  if (!context)
    return () => controller.abort();

  const handles: Array<{ unregister: () => unknown }> = [];
  const named: string[] = [];

  for (const tool of agent.tools) {
    const definition = {
      ...tool,
      annotations: {
        readOnlyHint: tool.name !== 'act',
        untrustedContentHint: true,
      },
      execute: (input: never, options?: { signal?: AbortSignal }) => {
        if (tool.name === 'act')
          return agent.act(input, { allow, signal: options?.signal });
        if (tool.name === 'query')
          return agent.query(input, { allow, signal: options?.signal });
        return agent.snapshot();
      },
    };

    try {
      const handle = context.registerTool(definition, { signal: controller.signal }) as { unregister?: () => unknown; catch?: (onError: (error: unknown) => void) => unknown } | undefined;

      if (typeof handle?.unregister === 'function')
        handles.push(handle as { unregister: () => unknown });
      else
        named.push(tool.name);

      handle?.catch?.((error) => {
        if (__DEV__)
          console.warn(`[primitives] registerTools: could not register "${tool.name}".`, error);
      });
    }
    catch (error) {
      if (__DEV__)
        console.warn(`[primitives] registerTools: could not register "${tool.name}".`, error);
    }
  }

  return () => {
    if (controller.signal.aborted)
      return;

    controller.abort();

    for (const handle of handles) {
      try {
        handle.unregister();
      }
      catch {
        // Already gone, like after the browser revoked it.
      }
    }

    for (const name of named) {
      try {
        context.unregisterTool?.(name);
      }
      catch {
        // Already gone, like after the browser revoked it.
      }
    }
  };
}

import type { App } from 'vue';
import type { Agent, AgentAllow, AgentOptions } from './types';
import { createAgent } from './engine';
import { injectAgent } from './context';
import { registerTools } from './webmcp';

export interface AgentPluginOptions extends AgentOptions {
  /** Also register the tools with the browser's agent through WebMCP. */
  webmcp?: { allow: AgentAllow };
}

/**
 * `app.use(AgentPlugin, options)`: creates an agent, gives it the app's
 * components and, with `webmcp`, registers its tools with the browser.
 * Everything is undone on `app.unmount()`.
 */
export const AgentPlugin = {
  install(app: App, options: AgentPluginOptions = {}): void {
    const { webmcp, ...agentOptions } = options;
    const agent = createAgent(agentOptions);
    app.use(agent);

    if (webmcp && globalThis.document !== undefined) {
      const unregister = registerTools(agent, webmcp);
      const unmount = app.unmount.bind(app);
      app.unmount = () => {
        unregister();
        unmount();
      };
    }
  },
};

/** The agent installed on the app, or `null` (no agent, or on the server). */
export function useAgent(): Agent | null {
  return injectAgent(null);
}

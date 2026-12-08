import type { AgentDescriptor } from './types';
import { getCurrentScope, onScopeDispose } from 'vue';
import { injectAgentRegistry } from './context';

/**
 * Announces a component to the agent bridge for as long as the current scope
 * lives. Composables call it with a descriptor of their state and actions.
 * Without a bridge (no `AgentPlugin`, or on the server) it does nothing and
 * reads nothing, so components pay for it only when an agent is present.
 */
export function useAgentDescriptor(descriptor: AgentDescriptor): void {
  const registry = injectAgentRegistry(null);

  if (!registry)
    return;

  const unregister = registry.register(descriptor);

  if (getCurrentScope())
    onScopeDispose(unregister);
}

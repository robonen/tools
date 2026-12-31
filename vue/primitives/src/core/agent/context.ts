// The injection contexts of the agent bridge, apart from the registry and the
// engine, so `useAgentDescriptor` (imported by every component) stays tiny.
import type { AgentRegistry } from './registry';
import type { Agent } from './types';
import { useContextFactory } from '@robonen/vue';

export const {
  inject: injectAgentRegistry,
  appProvide: appProvideAgentRegistry,
  provide: provideAgentRegistry,
} = useContextFactory<AgentRegistry | null>('agent-registry');

export const {
  inject: injectAgent,
  appProvide: appProvideAgent,
  provide: provideAgent,
} = useContextFactory<Agent | null>('agent');

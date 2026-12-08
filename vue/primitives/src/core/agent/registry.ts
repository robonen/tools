import type { AgentDescriptor } from './types';

/** A registered component. */
export interface AgentRegistration {
  readonly id: number;
  readonly descriptor: AgentDescriptor;
}

/**
 * Where components announce themselves. `createAgent` makes one and the
 * plugin provides it to the app; without it, `useAgentDescriptor` does nothing.
 */
export interface AgentRegistry {
  register: (descriptor: AgentDescriptor) => () => void;
  readonly registrations: ReadonlySet<AgentRegistration>;
  /** Called when a registration comes or goes. */
  onChange: (listener: (registration: AgentRegistration, added: boolean) => void) => () => void;
}

export function createAgentRegistry(): AgentRegistry {
  const registrations = new Set<AgentRegistration>();
  const listeners = new Set<(registration: AgentRegistration, added: boolean) => void>();
  let next = 1;

  return {
    registrations,
    register(descriptor) {
      const registration: AgentRegistration = { id: next++, descriptor };
      registrations.add(registration);
      listeners.forEach(listener => listener(registration, true));

      return () => {
        if (registrations.delete(registration))
          listeners.forEach(listener => listener(registration, false));
      };
    },
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

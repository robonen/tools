import type { UseCommandGroupReturn } from './useCommandGroup';
import type { CommandItemIndicatorTarget } from './useCommandItem';
import type { UseCommandReturn } from './useCommand';
import { useContextFactory } from '@robonen/vue';

export type CommandContext = UseCommandReturn<unknown>;

const commandContext = useContextFactory<CommandContext | null>('command');

export const provideCommandContext = commandContext.provide;
export const injectOptionalCommandContext = (): CommandContext | null => commandContext.inject(null);

export function injectCommandContext(): CommandContext {
  const ctx = commandContext.inject(null);
  if (!ctx)
    throw new Error('Command parts must be used within CommandRoot.');
  return ctx;
}

export const {
  inject: injectCommandGroupContext,
  provide: provideCommandGroupContext,
} = useContextFactory<UseCommandGroupReturn | null>('command-group');

export const {
  inject: injectCommandItemContext,
  provide: provideCommandItemContext,
} = useContextFactory<CommandItemIndicatorTarget>('command-item');

export const useCommandContext = injectCommandContext;
export const useCommandGroupContext = injectCommandGroupContext;
export const useCommandItemContext = injectCommandItemContext;

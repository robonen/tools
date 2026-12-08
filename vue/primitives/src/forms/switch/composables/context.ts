import type { UseSwitchReturn } from './useSwitch';
import { useContextFactory } from '@robonen/vue';

/** What the switch root shares with its parts: the whole `useSwitch` result. */
export type SwitchContext = UseSwitchReturn<unknown>;

export const {
  inject: injectSwitchContext,
  provide: provideSwitchContext,
} = useContextFactory<SwitchContext>('switch');

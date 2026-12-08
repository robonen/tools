import type { UseTabsReturn } from './useTabs';
import { useContextFactory } from '@robonen/vue';

/** What the tabs root shares with its parts: the whole `useTabs` result. */
export type TabsContext = UseTabsReturn;

export const {
  inject: injectTabsContext,
  provide: provideTabsContext,
} = useContextFactory<TabsContext>('tabs');

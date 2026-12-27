import type { UseTooltipReturn } from './useTooltip';
import type { UseTooltipProviderReturn } from './useTooltipProvider';
import { useContextFactory } from '@robonen/vue';
import { inject } from 'vue';

/** What the provider shares with its tooltips: the `useTooltipProvider` result. */
export type TooltipProviderContext = UseTooltipProviderReturn;
/** What the tooltip root shares with its parts: the whole `useTooltip` result. */
export type TooltipContext = UseTooltipReturn;

const provider = useContextFactory<TooltipProviderContext>('tooltip-provider');

export const injectTooltipProviderContext = provider.inject;
export const provideTooltipProviderContext = provider.provide;
/** The provider around, or `null`. */
export const findTooltipProviderContext = () => inject(provider.key, null);

export const {
  inject: injectTooltipContext,
  provide: provideTooltipContext,
} = useContextFactory<TooltipContext>('tooltip');

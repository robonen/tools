import type { UseAccordionReturn } from './useAccordion';
import type { UseAccordionItemReturn } from './useAccordionItem';
import { useContextFactory } from '@robonen/vue';

/** What an accordion shares with its items: the whole `useAccordion` result. */
export type AccordionContext = UseAccordionReturn;
/** What an item shares with its header, trigger and content. */
export type AccordionItemContext = UseAccordionItemReturn;

export const {
  inject: injectAccordionContext,
  provide: provideAccordionContext,
} = useContextFactory<AccordionContext>('accordion');

export const {
  inject: injectAccordionItemContext,
  provide: provideAccordionItemContext,
} = useContextFactory<AccordionItemContext>('accordion-item');

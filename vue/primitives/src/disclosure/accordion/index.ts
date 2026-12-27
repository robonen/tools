export { default as AccordionRoot } from './components/AccordionRoot.vue';
export type { AccordionModel, AccordionRootProps } from './components/AccordionRoot.vue';
export { default as AccordionItem } from './components/AccordionItem.vue';
export type { AccordionItemProps } from './components/AccordionItem.vue';
export { default as AccordionHeader } from './components/AccordionHeader.vue';
export type { AccordionHeaderProps } from './components/AccordionHeader.vue';
export { default as AccordionTrigger } from './components/AccordionTrigger.vue';
export type { AccordionTriggerProps } from './components/AccordionTrigger.vue';
export { default as AccordionContent } from './components/AccordionContent.vue';
export type { AccordionContentProps } from './components/AccordionContent.vue';
export {
  type AccordionContext,
  type AccordionItemContext,
  injectAccordionContext,
  injectAccordionItemContext,
  provideAccordionContext,
  provideAccordionItemContext,
} from './composables/context';
export {
  type AccordionChangeReason,
  type AccordionType,
  type AccordionValue,
  useAccordion,
  type UseAccordionOptions,
  type UseAccordionReturn,
} from './composables/useAccordion';
export {
  type AccordionMembership,
  useAccordionItem,
  type UseAccordionItemOptions,
  type UseAccordionItemReturn,
} from './composables/useAccordionItem';

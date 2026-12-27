export { default as TooltipProvider } from './components/TooltipProvider.vue';
export type { TooltipProviderProps } from './components/TooltipProvider.vue';
export { default as TooltipRoot } from './components/TooltipRoot.vue';
export type { TooltipRootEmits, TooltipRootProps } from './components/TooltipRoot.vue';
export { default as TooltipTrigger } from './components/TooltipTrigger.vue';
export type { TooltipTriggerProps } from './components/TooltipTrigger.vue';
export { default as TooltipPortal } from './components/TooltipPortal.vue';
export type { TooltipPortalProps } from './components/TooltipPortal.vue';
export { default as TooltipContent } from './components/TooltipContent.vue';
export type { TooltipContentEmits, TooltipContentProps } from './components/TooltipContent.vue';
/** The content is hoverable unless `disableHoverableContent` is set: these names stay for existing code. */
export {
  default as TooltipContentHoverable,
  type TooltipContentEmits as TooltipContentHoverableEmits,
  type TooltipContentProps as TooltipContentHoverableProps,
  type TooltipContentEmits as TooltipContentImplEmits,
  type TooltipContentProps as TooltipContentImplProps,
} from './components/TooltipContent.vue';
export { PopperArrow as TooltipArrow, type PopperArrowProps as TooltipArrowProps } from '../popper';
export {
  injectTooltipContext,
  injectTooltipProviderContext,
  provideTooltipContext,
  provideTooltipProviderContext,
  type TooltipContext,
  type TooltipProviderContext,
} from './composables/context';
export { TOOLTIP_OPEN_EVENT, type TooltipState } from './composables/constants';
export { type TooltipChangeReason, useTooltip, type UseTooltipOptions, type UseTooltipReturn } from './composables/useTooltip';
export { useTooltipProvider, type UseTooltipProviderOptions, type UseTooltipProviderReturn } from './composables/useTooltipProvider';
export { useTooltipTrigger, type UseTooltipTriggerOptions, type UseTooltipTriggerReturn } from './composables/useTooltipTrigger';
export { type TooltipContentDefaults, useTooltipContent, type UseTooltipContentOptions, type UseTooltipContentReturn } from './composables/useTooltipContent';

export {
  DialogClose as DrawerClose,
  type DialogCloseProps as DrawerCloseProps,
  DialogDescription as DrawerDescription,
  type DialogDescriptionProps as DrawerDescriptionProps,
  DialogPortal as DrawerPortal,
  type DialogPortalProps as DrawerPortalProps,
  DialogTitle as DrawerTitle,
  type DialogTitleProps as DrawerTitleProps,
  DialogTrigger as DrawerTrigger,
  type DialogTriggerProps as DrawerTriggerProps,
} from '../dialog';
export { default as DrawerRoot } from './components/DrawerRoot.vue';
export type { DrawerRootEmits, DrawerRootProps } from './components/rootOptions';
export { default as DrawerRootNested } from './components/DrawerRootNested.vue';
export { default as DrawerContent } from './components/DrawerContent.vue';
export type { DrawerContentEmits, DrawerContentProps } from './components/DrawerContent.vue';
export { default as DrawerOverlay } from './components/DrawerOverlay.vue';
export type { DrawerOverlayProps } from './components/DrawerOverlay.vue';
export { default as DrawerHandle } from './components/DrawerHandle.vue';
export type { DrawerHandleProps } from './components/DrawerHandle.vue';
export { type DrawerContext, injectDrawerContext, provideDrawerContext } from './composables/context';
export { type DrawerChangeReason, type DrawerSnapPoint, useDrawer, type UseDrawerOptions, type UseDrawerReturn } from './composables/useDrawer';
export { useDrawerContent, type UseDrawerContentOptions, type UseDrawerContentReturn } from './composables/useDrawerContent';
export { useDrawerHandle, type UseDrawerHandleOptions, type UseDrawerHandleReturn } from './composables/useDrawerHandle';
export { useDrawerOverlay, type UseDrawerOverlayOptions, type UseDrawerOverlayReturn } from './composables/useDrawerOverlay';
export type { DrawerDirection, DrawerPhase } from './engine/types';

export {
  DialogDescription as AlertDialogDescription,
  type DialogDescriptionProps as AlertDialogDescriptionProps,
  DialogOverlay as AlertDialogOverlay,
  type DialogOverlayProps as AlertDialogOverlayProps,
  DialogPortal as AlertDialogPortal,
  type DialogPortalProps as AlertDialogPortalProps,
  DialogTitle as AlertDialogTitle,
  type DialogTitleProps as AlertDialogTitleProps,
  DialogTrigger as AlertDialogTrigger,
  type DialogTriggerProps as AlertDialogTriggerProps,
} from '../dialog';
export { default as AlertDialogRoot } from './components/AlertDialogRoot.vue';
export type { AlertDialogRootProps } from './components/AlertDialogRoot.vue';
export { default as AlertDialogContent } from './components/AlertDialogContent.vue';
export type { AlertDialogContentEmits, AlertDialogContentProps } from './components/AlertDialogContent.vue';
export { default as AlertDialogCancel } from './components/AlertDialogCancel.vue';
export type { AlertDialogCancelProps } from './components/AlertDialogCancel.vue';
export { default as AlertDialogAction } from './components/AlertDialogAction.vue';
export type { AlertDialogActionProps } from './components/AlertDialogAction.vue';
export { type AlertDialogContext, injectAlertDialogContext, provideAlertDialogContext } from './composables/context';
export { useAlertDialog, type UseAlertDialogOptions, type UseAlertDialogReturn } from './composables/useAlertDialog';
export { useAlertDialogContent, type UseAlertDialogContentOptions, type UseAlertDialogContentReturn } from './composables/useAlertDialogContent';

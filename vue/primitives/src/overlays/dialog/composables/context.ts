import type { UseDialogReturn } from './useDialog';
import { useContextFactory } from '@robonen/vue';

/** What the dialog root shares with its parts: the whole `useDialog` result. */
export type DialogContext = UseDialogReturn;

export const {
  inject: injectDialogContext,
  provide: provideDialogContext,
} = useContextFactory<DialogContext>('dialog');

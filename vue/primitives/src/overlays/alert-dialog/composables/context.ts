import type { UseAlertDialogReturn } from './useAlertDialog';
import { useContextFactory } from '@robonen/vue';

/** What the alert dialog root shares with its parts: the whole `useAlertDialog` result (also given as the dialog context). */
export type AlertDialogContext = UseAlertDialogReturn;

export const {
  inject: injectAlertDialogContext,
  provide: provideAlertDialogContext,
} = useContextFactory<AlertDialogContext>('alert-dialog');

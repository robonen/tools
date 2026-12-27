import type { UseDialogContentOptions } from '../../dialog/composables/useDialogContent';
import type { UseAlertDialogReturn } from './useAlertDialog';
import { useDialogContent } from '../../dialog/composables/useDialogContent';

export interface UseAlertDialogContentOptions extends Omit<UseDialogContentOptions, 'dialog' | 'role'> {
  /** The alert dialog this content belongs to (`useAlertDialog`). */
  dialog: UseAlertDialogReturn;
}

/**
 * The window of an alert dialog: a `useDialogContent` with
 * `role="alertdialog"`. A click or focus outside does not close it (the
 * handlers still run, already prevented): only an answer or Escape does. On
 * open, focus goes to the cancel button (without scrolling), unless
 * `onOpenAutoFocus` prevents it or there is none.
 */
export function useAlertDialogContent(options: UseAlertDialogContentOptions) {
  const { dialog } = options;

  return useDialogContent({
    ...options,
    role: 'alertdialog',
    onPointerDownOutside: (event) => {
      event.preventDefault();
      options.onPointerDownOutside?.(event);
    },
    onFocusOutside: (event) => {
      event.preventDefault();
      options.onFocusOutside?.(event);
    },
    onOpenAutoFocus: (event) => {
      options.onOpenAutoFocus?.(event);
      const cancel = dialog.cancelElement.value;

      if (event.defaultPrevented || !cancel)
        return;

      event.preventDefault();
      cancel.focus({ preventScroll: true });
    },
  });
}

export type UseAlertDialogContentReturn = ReturnType<typeof useAlertDialogContent>;

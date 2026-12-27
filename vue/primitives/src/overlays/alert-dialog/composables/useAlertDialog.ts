import type { UseDialogOptions } from '../../dialog/composables/useDialog';
import { definePart, useElement } from '../../../core/parts';
import { useDialog } from '../../dialog/composables/useDialog';

export type UseAlertDialogOptions = Omit<UseDialogOptions, 'modal' | 'kind'>;

/**
 * A dialog that interrupts with something that needs an answer (WAI-ARIA
 * alertdialog): deleting data, discarding changes. A modal `useDialog` whose
 * content (`useAlertDialogContent`) is a `role="alertdialog"`, ignores clicks
 * and focus outside, and puts focus on the `cancel` button when it opens, the
 * safe choice. Adds the `cancel` and `action` parts (both close it; run your
 * work in the action's own click handler).
 *
 * @example
 * const alert = useAlertDialog();
 * const { rendered, parts: { content } } = useAlertDialogContent({ dialog: alert });
 */
export function useAlertDialog(options: UseAlertDialogOptions = {}) {
  const dialog = useDialog({ ...options, modal: true, kind: 'alert-dialog' });
  const cancelElement = useElement<HTMLElement>();

  const cancel = definePart(() => ({ ...dialog.parts.close.value, 'data-alert-dialog-cancel': '' }), cancelElement.setRef);
  const action = definePart(() => ({ ...dialog.parts.close.value, 'data-alert-dialog-action': '' }));

  return {
    ...dialog,
    /** The cancel button once bound; it gets focus on open. */
    cancelElement: cancelElement.el,
    parts: { ...dialog.parts, cancel, action },
  };
}

export type UseAlertDialogReturn = ReturnType<typeof useAlertDialog>;

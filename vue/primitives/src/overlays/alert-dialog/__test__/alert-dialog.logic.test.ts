import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useAlertDialog } from '../composables/useAlertDialog';
import { useAlertDialogContent } from '../composables/useAlertDialogContent';

function setup(options: Parameters<typeof useAlertDialog>[0] = {}, content: Omit<Parameters<typeof useAlertDialogContent>[0], 'dialog'> = {}) {
  return runComposable(() => {
    const dialog = useAlertDialog({ id: 'a', ...options });
    return { dialog, content: useAlertDialogContent({ dialog, ...content }) };
  });
}

describe('useAlertDialog (logic)', () => {
  it('is always modal and its content is an alertdialog', () => {
    const { result, stop } = setup({ defaultOpen: true });
    expect(result.dialog.modal.value).toBe(true);
    expect(result.content.parts.content.value).toMatchObject({ id: 'a-content', role: 'alertdialog', 'aria-modal': 'true' });
    stop();
  });

  it('cancel and action close it, each marked', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ defaultOpen: true, onChange });
    expect(result.dialog.parts.cancel.value).toMatchObject({ type: 'button', 'data-alert-dialog-cancel': '' });
    expect(result.dialog.parts.action.value).toMatchObject({ type: 'button', 'data-alert-dialog-action': '' });
    (result.dialog.parts.action.value.onClick as (e: Event) => void)(new Event('click'));
    expect(result.dialog.open.value).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: 'close', source: 'user' }));
    stop();
  });

  it('keeps the dialog parts and has no cancel element until one is bound', () => {
    const { result, stop } = setup();
    expect(Object.keys(result.dialog.parts)).toEqual(['trigger', 'title', 'description', 'close', 'cancel', 'action']);
    expect(result.dialog.cancelElement.value).toBeNull();
    stop();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useDialog } from '../composables/useDialog';
import { useDialogContent } from '../composables/useDialogContent';
import { useDialogOverlay } from '../composables/useDialogOverlay';

function setup(options: Parameters<typeof useDialog>[0] = {}) {
  return runComposable(() => {
    const dialog = useDialog({ id: 'd', ...options });
    return { dialog, content: useDialogContent({ dialog }), overlay: useDialogOverlay({ dialog }) };
  });
}

describe('useDialog (logic)', () => {
  it('opens and closes with a reason', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ onChange });
    expect(result.dialog.rendered.value).toBe(false);
    result.dialog.toggle({ reason: 'press', source: 'user' });
    expect(result.dialog.open.value).toBe(true);
    expect(result.dialog.rendered.value).toBe(true);
    expect(result.content.rendered.value).toBe(true);
    result.dialog.setOpen(false, { reason: 'escape' });
    expect(onChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: 'escape' }));
    stop();
  });

  it('follows and writes back a controlling ref, and can be canceled', () => {
    const open = ref(false);
    const { result, stop } = setup({ open, onBeforeChange: (next, details) => !next && details.reason === 'outside' && details.cancel() });
    result.dialog.setOpen(true);
    expect(open.value).toBe(true);
    expect(result.dialog.setOpen(false, { reason: 'outside' })).toBe(false);
    expect(open.value).toBe(true);
    stop();
  });

  it('describes the trigger, the close button and the content', () => {
    const { result, stop } = setup({ defaultOpen: true });
    expect(result.dialog.parts.trigger.value).toMatchObject({ type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': true, 'data-state': 'open' });
    expect(result.dialog.parts.close.value).toMatchObject({ type: 'button' });
    expect(result.content.parts.content.value).toMatchObject({ id: 'd-content', role: 'dialog', 'aria-modal': 'true', tabindex: -1, 'data-state': 'open' });
    // Unbound title and description: nothing to point at.
    expect(result.content.parts.content.value['aria-labelledby']).toBeUndefined();
    expect(result.content.parts.content.value['aria-describedby']).toBeUndefined();
    stop();
  });

  it('renders an overlay only for modal dialogs', () => {
    const modal = ref(true);
    const { result, stop } = setup({ defaultOpen: true, modal });
    expect(result.overlay.rendered.value).toBe(true);
    modal.value = false;
    expect(result.overlay.rendered.value).toBe(false);
    expect(result.content.parts.content.value['aria-modal']).toBeUndefined();
    stop();
  });

  it('takes role alertdialog', () => {
    const { result, stop } = runComposable(() => {
      const dialog = useDialog({ defaultOpen: true });
      return useDialogContent({ dialog, role: 'alertdialog' });
    });
    expect(result.parts.content.value.role).toBe('alertdialog');
    stop();
  });
});

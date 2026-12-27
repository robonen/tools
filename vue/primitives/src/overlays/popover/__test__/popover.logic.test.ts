import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { usePopover } from '../composables/usePopover';
import { usePopoverAnchor } from '../composables/usePopoverAnchor';
import { usePopoverContent } from '../composables/usePopoverContent';

function setup(options: Parameters<typeof usePopover>[0] = {}) {
  return runComposable(() => {
    const popover = usePopover({ id: 'p', ...options });
    return { popover, content: usePopoverContent({ popover }) };
  });
}

describe('usePopover (logic)', () => {
  it('is non-modal by default and modal on request', () => {
    const a = setup();
    expect(a.result.popover.modal.value).toBe(false);
    a.stop();
    const b = setup({ modal: true });
    expect(b.result.popover.modal.value).toBe(true);
    b.stop();
  });

  it('the trigger has an id that names the content', () => {
    const { result, stop } = setup({ defaultOpen: true });
    expect(result.popover.parts.trigger.value).toMatchObject({ id: 'p-trigger', type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': true });
    expect(result.content.parts.content.value).toMatchObject({ id: 'p-content', role: 'dialog', 'aria-labelledby': 'p-trigger', 'data-state': 'open' });
    expect(result.content.parts.content.value['aria-modal']).toBeUndefined();
    stop();
  });

  it('the trigger toggles it and reports the reason', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ onChange });
    (result.popover.parts.trigger.value.onClick as (e: Event) => void)(new Event('click'));
    expect(result.popover.open.value).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ reason: 'press', source: 'user' }));
    (result.popover.parts.close.value.onClick as (e: Event) => void)(new Event('click'));
    expect(result.popover.open.value).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ reason: 'close' }));
    stop();
  });

  it('counts custom anchors while they live', () => {
    const { result, stop } = runComposable(() => {
      const popover = usePopover();
      return { popover };
    });
    expect(result.popover.hasCustomAnchor.value).toBe(false);
    const anchor = runComposable(() => usePopoverAnchor({ popover: result.popover }));
    expect(result.popover.hasCustomAnchor.value).toBe(true);
    anchor.stop();
    expect(result.popover.hasCustomAnchor.value).toBe(false);
    stop();
  });

  it('the content carries the --popover-* variables', () => {
    const { result, stop } = setup({ defaultOpen: true });
    const style = [result.content.parts.content.value.style].flat();
    expect(style).toContainEqual(expect.objectContaining({ '--popover-trigger-width': 'var(--popper-anchor-width)' }));
    stop();
  });
});

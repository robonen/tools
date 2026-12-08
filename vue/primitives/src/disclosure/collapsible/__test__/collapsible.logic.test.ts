import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useCollapsible } from '../composables/useCollapsible';

const key = (k: string) => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false, preventDefault: vi.fn() }) as unknown as KeyboardEvent;
interface Handlers {
  onKeydown: (e: KeyboardEvent) => void;
  onBeforematch: (e: Event) => void;
}

describe('useCollapsible (logic)', () => {
  it('toggles and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useCollapsible({ onChange }));
    expect(result.open.value).toBe(false);
    expect(result.rendered.value).toBe(false);
    result.toggle({ reason: 'press', source: 'user' });
    expect(result.open.value).toBe(true);
    expect(result.rendered.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: 'press', source: 'user' }));
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const open = ref(false);
    const { result, stop } = runComposable(() => useCollapsible({ open }));
    result.setOpen(true);
    expect(open.value).toBe(true);
    open.value = false;
    expect(result.open.value).toBe(false);
    stop();
  });

  it('can be canceled, and refuses changes while disabled', () => {
    const disabled = ref(false);
    const { result, stop } = runComposable(() => useCollapsible({ disabled, onBeforeChange: (open, details) => open && details.reason === 'found' && details.cancel() }));
    expect(result.setOpen(true, { reason: 'found' })).toBe(false);
    disabled.value = true;
    expect(result.toggle()).toBe(false);
    expect(result.parts.trigger.value).toMatchObject({ disabled: true, 'data-disabled': '' });
    stop();
  });

  it('describes the trigger and the content', () => {
    const { result, stop } = runComposable(() => useCollapsible({ defaultOpen: true, id: 'faq' }));
    expect(result.parts.trigger.value).toMatchObject({ type: 'button', 'aria-expanded': true, 'aria-controls': 'faq', 'data-state': 'open' });
    expect(result.parts.trigger.value.role).toBeUndefined();
    expect(result.parts.content.value).toMatchObject({ id: 'faq', 'data-state': 'open', hidden: undefined });
    stop();
  });

  it('switches the motion off until the first change when open from the start', () => {
    const { result, stop } = runComposable(() => useCollapsible({ defaultOpen: true }));
    expect(result.parts.content.value.style).toEqual({ animationName: 'none', transitionDuration: '0s' });
    result.toggle();
    expect(result.parts.content.value.style).toBeUndefined();
    stop();

    const closed = runComposable(() => useCollapsible());
    expect(closed.result.parts.content.value.style).toBeUndefined();
    closed.stop();
  });

  it('keeps closed content findable without unmountOnHide, and opens when it is found', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useCollapsible({ unmountOnHide: false, onChange }));
    expect(result.rendered.value).toBe(true);
    expect(result.parts.content.value.hidden).toBe('until-found');
    expect(result.parts.trigger.value['aria-controls']).toBe(result.parts.content.value.id);
    (result.parts.content.value as unknown as Handlers).onBeforematch(new Event('beforematch'));
    expect(result.open.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: 'found' }));
    stop();
  });

  it('gives a non-button trigger a role, focus and Space/Enter', () => {
    const { result, stop } = runComposable(() => useCollapsible({ nativeButton: false }));
    const trigger = () => result.parts.trigger.value as Record<string, unknown> & Handlers;
    expect(trigger()).toMatchObject({ role: 'button', tabindex: 0, type: undefined });
    trigger().onKeydown(key('Enter'));
    expect(result.open.value).toBe(true);
    trigger().onKeydown(key(' '));
    expect(result.open.value).toBe(false);
    trigger().onKeydown(key('a'));
    expect(result.open.value).toBe(false);
    stop();
  });
});

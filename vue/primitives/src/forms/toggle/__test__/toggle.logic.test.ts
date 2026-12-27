import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useToggle } from '../composables/useToggle';

const key = (k: string) => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false, preventDefault: vi.fn() }) as unknown as KeyboardEvent;

describe('useToggle (logic)', () => {
  it('toggles and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useToggle({ onChange }));
    expect(result.pressed.value).toBe(false);
    result.toggle({ source: 'user', reason: 'press' });
    expect(result.pressed.value).toBe(true);
    expect(result.state.value).toBe('on');
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'user', reason: 'press' }));
    stop();
  });

  it('starts from its default and treats an unset controlled getter as uncontrolled', () => {
    const { result, stop } = runComposable(() => useToggle({ defaultValue: true, modelValue: () => undefined }));
    expect(result.pressed.value).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref(false);
    const { result, stop } = runComposable(() => useToggle({ modelValue: model }));
    result.toggle();
    expect(model.value).toBe(true);
    model.value = false;
    expect(result.pressed.value).toBe(false);
    stop();
  });

  it('lets onBeforeChange cancel a change', () => {
    const { result, stop } = runComposable(() => useToggle({ onBeforeChange: (_, details) => details.cancel() }));
    expect(result.toggle()).toBe(false);
    expect(result.pressed.value).toBe(false);
    stop();
  });

  it('refuses changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useToggle({ disabled }));
    expect(result.setPressed(true)).toBe(false);
    disabled.value = false;
    expect(result.setPressed(true)).toBe(true);
    stop();
  });

  it('describes a native button root', () => {
    const { result, stop } = runComposable(() => useToggle({ defaultValue: true }));
    expect(result.parts.root.value).toMatchObject({
      type: 'button',
      role: undefined,
      'aria-pressed': true,
      'aria-checked': undefined,
      'data-state': 'on',
    });
    expect(result.parts.root.value.tabindex).toBeUndefined();
    stop();
  });

  it('adds focus, aria-disabled and Space/Enter to a non-native root', () => {
    const disabled = ref(false);
    const { result, stop } = runComposable(() => useToggle({ nativeButton: false, disabled }));
    const root = () => result.parts.root.value as Record<string, unknown> & { onKeydown: (e: KeyboardEvent) => void };
    expect(root()).toMatchObject({ tabindex: 0, type: undefined, disabled: undefined });
    root().onKeydown(key(' '));
    expect(result.pressed.value).toBe(true);
    root().onKeydown(key('Enter'));
    expect(result.pressed.value).toBe(false);
    root().onKeydown(key('a'));
    expect(result.pressed.value).toBe(false);
    disabled.value = true;
    expect(root()).toMatchObject({ tabindex: -1, 'aria-disabled': true });
    root().onKeydown(key(' '));
    expect(result.pressed.value).toBe(false);
    stop();
  });

  it('takes extra key bindings and removes defaults with null', () => {
    const { result, stop } = runComposable(() => useToggle({ nativeButton: false, keymap: { Enter: null, t: 'toggle' } }));
    const root = () => result.parts.root.value as { onKeydown: (e: KeyboardEvent) => void };
    root().onKeydown(key('Enter'));
    expect(result.pressed.value).toBe(false);
    root().onKeydown(key('t'));
    expect(result.pressed.value).toBe(true);
    stop();
  });

  it('describes a form input that submits "on" or a custom value while on', () => {
    const value = ref<string | undefined>(undefined);
    const { result, stop } = runComposable(() => useToggle({ name: 'bold', defaultValue: true, value }));
    expect(result.hasInput.value).toBe(true);
    expect(result.parts.input.value).toMatchObject({ type: 'checkbox', name: 'bold', value: 'on', checked: true });
    value.value = 'yes';
    expect(result.parts.input.value.value).toBe('yes');
    stop();
  });
});

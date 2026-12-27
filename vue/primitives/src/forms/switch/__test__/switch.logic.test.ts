import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useSwitch } from '../composables/useSwitch';

const key = (k: string) => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false, preventDefault: vi.fn() }) as unknown as KeyboardEvent;

describe('useSwitch (logic)', () => {
  it('toggles between false and true by default and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useSwitch({ onChange }));
    expect(result.checked.value).toBe(false);
    result.toggle({ source: 'user', reason: 'press' });
    expect(result.value.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'user', reason: 'press' }));
    stop();
  });

  it('uses a string pair', () => {
    const { result, stop } = runComposable(() => useSwitch<'on' | 'off'>({ truthy: 'on', falsy: 'off', defaultValue: 'off' }));
    result.setChecked(true);
    expect(result.value.value).toBe('on');
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('compares an object pair by identity', () => {
    const on = { mode: 'dark' };
    const off = { mode: 'light' };
    const { result, stop } = runComposable(() => useSwitch({ truthy: on, falsy: off, defaultValue: off }));
    result.toggle();
    expect(result.value.value).toBe(on);
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('treats getters of unset values as the defaults', () => {
    const { result, stop } = runComposable(() => useSwitch({ truthy: () => undefined, falsy: () => undefined, modelValue: () => true }));
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref(false);
    const { result, stop } = runComposable(() => useSwitch({ modelValue: model }));
    result.toggle();
    expect(model.value).toBe(true);
    model.value = false;
    expect(result.checked.value).toBe(false);
    stop();
  });

  it('refuses changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useSwitch({ disabled }));
    expect(result.toggle()).toBe(false);
    disabled.value = false;
    expect(result.toggle()).toBe(true);
    stop();
  });

  it('describes a native button root', () => {
    const { result, stop } = runComposable(() => useSwitch({ required: true, defaultValue: true }));
    expect(result.parts.root.value).toMatchObject({
      type: 'button',
      role: 'switch',
      'aria-checked': true,
      'aria-required': true,
      'data-state': 'checked',
    });
    expect(result.parts.root.value.tabindex).toBeUndefined();
    expect(result.parts.root.value.onKeydown).toBeUndefined();
    expect(result.parts.thumb.value).toEqual({ 'data-state': 'checked', 'data-disabled': undefined });
    stop();
  });

  it('adds focus, aria-disabled and Space/Enter to a non-native root', () => {
    const disabled = ref(false);
    const { result, stop } = runComposable(() => useSwitch({ nativeButton: false, disabled }));
    const root = () => result.parts.root.value as Record<string, unknown> & { onKeydown: (e: KeyboardEvent) => void };
    expect(root()).toMatchObject({ tabindex: 0, type: undefined, disabled: undefined });

    root().onKeydown(key(' '));
    expect(result.checked.value).toBe(true);
    root().onKeydown(key('Enter'));
    expect(result.checked.value).toBe(false);
    root().onKeydown(key('a'));
    expect(result.checked.value).toBe(false);

    disabled.value = true;
    expect(root()).toMatchObject({ tabindex: -1, 'aria-disabled': true });
    stop();
  });

  it('takes keymap overrides on a non-native root', () => {
    const { result, stop } = runComposable(() => useSwitch({ nativeButton: false, keymap: { Enter: null, t: 'toggle' } }));
    const onKeydown = (result.parts.root.value as { onKeydown: (e: KeyboardEvent) => void }).onKeydown;
    onKeydown(key('Enter'));
    expect(result.checked.value).toBe(false);
    onKeydown(key('t'));
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('describes the form input', () => {
    const name = ref<string | undefined>();
    const { result, stop } = runComposable(() => useSwitch<'on' | 'off'>({ name, truthy: 'on', falsy: 'off', defaultValue: 'on' }));
    expect(result.hasInput.value).toBe(false);
    name.value = 'theme';
    expect(result.hasInput.value).toBe(true);
    expect(result.parts.input.value).toMatchObject({ type: 'checkbox', name: 'theme', value: 'on', checked: true, tabindex: -1 });
    stop();
  });

  it('submits an explicit value over the serialized truthy one', () => {
    const { result, stop } = runComposable(() => useSwitch({ name: 'x', value: 'yes', truthy: { a: 1 }, falsy: { a: 0 } }));
    expect(result.parts.input.value.value).toBe('yes');
    stop();
  });
});

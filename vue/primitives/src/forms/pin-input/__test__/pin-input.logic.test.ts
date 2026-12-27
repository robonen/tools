import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { usePinInput } from '../composables/usePinInput';

const pin = (options: Parameters<typeof usePinInput>[0] = {}) => runComposable(() => usePinInput(options));

describe('usePinInput (logic)', () => {
  it('holds a character per cell, `length` of them', () => {
    const { result, stop } = pin({ defaultValue: ['1', '23', '4', '5', '6'] });
    expect(result.value.value).toEqual(['1', '2', '4', '5']);
    expect(result.code.value).toBe('1245');
    expect(result.isComplete.value).toBe(true);
    stop();
  });

  it('follows a changing length', () => {
    const length = ref(4);
    const { result, stop } = pin({ length, defaultValue: ['a', 'b', 'c'] });
    length.value = 2;
    expect(result.value.value).toEqual(['a', 'b']);
    length.value = 5;
    expect(result.value.value).toEqual(['a', 'b', 'c', '', '']);
    stop();
  });

  it('puts characters in cells; numbers take digits only', () => {
    const type = ref<'text' | 'number'>('number');
    const { result, stop } = pin({ type });
    expect(result.setAt(0, 'a')).toBe(false);
    expect(result.setAt(0, '7')).toBe(true);
    expect(result.setAt(9, '1')).toBe(false);
    type.value = 'text';
    expect(result.setAt(1, 'a')).toBe(true);
    expect(result.code.value).toBe('7a');
    stop();
  });

  it('spreads text from a cell, skipping what the type refuses', () => {
    const { result, stop } = pin({ type: 'number', length: 6 });
    expect(result.fill('12-34', 1)).toBe(5);
    expect(result.value.value).toEqual(['', '1', '2', '3', '4', '']);
    expect(result.fill('999999', 4)).toBe(6);
    expect(result.value.value).toEqual(['', '1', '2', '3', '9', '9']);
    result.clear();
    expect(result.code.value).toBe('');
    stop();
  });

  it('reports a complete code, and a changed full one', () => {
    const onComplete = vi.fn();
    const { result, stop } = pin({ length: 2, onComplete });
    result.setAt(0, 'a');
    expect(onComplete).not.toHaveBeenCalled();
    result.setAt(1, 'b');
    expect(onComplete).toHaveBeenLastCalledWith('ab');
    result.setAt(0, 'c');
    expect(onComplete).toHaveBeenLastCalledWith('cb');
    expect(onComplete).toHaveBeenCalledTimes(2);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref<string[]>(['1']);
    const { result, stop } = pin({ modelValue: model });
    model.value = ['9', '8'];
    expect(result.code.value).toBe('98');
    result.setAt(2, '7');
    expect(model.value).toEqual(['9', '8', '7', '']);
    stop();
  });

  it('refuses changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = pin({ disabled });
    expect(result.setAt(0, 'a')).toBe(false);
    disabled.value = false;
    expect(result.setAt(0, 'a')).toBe(true);
    stop();
  });

  it('renders a form input only with a name, holding the joined code', () => {
    const name = ref<string>();
    const { result, stop } = pin({ name, defaultValue: ['4', '2'] });
    expect(result.hasInput.value).toBe(false);
    name.value = 'code';
    expect(result.hasInput.value).toBe(true);
    expect(result.parts.hiddenInput.value.value).toBe('42');
    stop();
  });

  it('marks the root complete and disabled, in the reading direction', () => {
    const { result, stop } = pin({ length: 1, defaultValue: ['x'], disabled: true, dir: 'rtl' });
    expect(result.parts.root.value).toMatchObject({ role: 'group', dir: 'rtl', 'data-complete': '', 'data-disabled': '' });
    stop();
  });
});

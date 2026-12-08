import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useListbox } from '../composables/useListbox';
import { useListboxOption } from '../composables/useListboxOption';

const key = (k: string, mods: Partial<KeyboardEvent> = {}) =>
  ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false, preventDefault: vi.fn(), ...mods }) as unknown as KeyboardEvent;

function setup(options: Parameters<typeof useListbox<string>>[0] = {}) {
  return runComposable(() => {
    const listbox = useListbox<string>({ id: 'l', ...options });
    const opts = ['Apple', 'Banana', 'Cherry'].map(value => useListboxOption({ listbox, value, textValue: value }));
    return { listbox, opts };
  });
}

describe('useListbox (logic)', () => {
  it('moves the highlight and selects with Enter', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ onChange });
    result.listbox.highlightEntry();
    expect(result.listbox.highlighted.value).toBe('Apple');
    result.listbox.onKeydown(key('ArrowDown'));
    result.listbox.onKeydown(key('Enter'));
    expect(result.listbox.value.value).toBe('Banana');
    expect(onChange).toHaveBeenCalledWith('Banana', expect.objectContaining({ reason: 'keyboard' }));
    stop();
  });

  it('typeahead and Space', () => {
    const { result, stop } = setup();
    result.listbox.onKeydown(key('c'));
    expect(result.listbox.highlighted.value).toBe('Cherry');
    result.listbox.onKeydown(key(' '));
    expect(result.listbox.value.value).toBe('Cherry');
    stop();
  });

  it('wraps only with loop, and ignores the other orientation', () => {
    const { result, stop } = setup({ loop: true });
    result.listbox.highlight('Cherry');
    result.listbox.onKeydown(key('ArrowDown'));
    expect(result.listbox.highlighted.value).toBe('Apple');
    expect(result.listbox.onKeydown(key('ArrowRight'))).toBe(false);
    stop();
  });

  it('multiple replace: Shift+arrows extend from the anchor, Ctrl+A selects all', () => {
    const { result, stop } = setup({ multiple: true, selectionBehavior: 'replace' });
    result.listbox.select('Apple');
    result.listbox.onKeydown(key('ArrowDown', { shiftKey: true }));
    expect(result.listbox.value.value).toEqual(['Apple', 'Banana']);
    result.listbox.onKeydown(key('a', { ctrlKey: true }));
    expect(result.listbox.value.value).toEqual(['Apple', 'Banana', 'Cherry']);
    stop();
  });

  it('describes the list and an option', () => {
    const { result, stop } = setup({ multiple: true, defaultValue: ['Banana'] });
    result.listbox.highlight('Banana');
    const id = result.listbox.parts.list.value['aria-activedescendant'];
    expect(result.listbox.parts.list.value).toMatchObject({ role: 'listbox', tabindex: 0, 'aria-multiselectable': true, 'aria-orientation': 'vertical' });
    expect(result.opts[1]!.parts.option.value).toMatchObject({ id, role: 'option', 'aria-selected': true, 'data-highlighted': '' });
    stop();
  });

  it('submits each selected value under the name', () => {
    const { result, stop } = setup({ multiple: true, name: 'fruit', defaultValue: ['Apple', 'Cherry'] });
    expect(result.listbox.inputs.value.map(i => [i.name, i.value])).toEqual([['fruit', 'Apple'], ['fruit', 'Cherry']]);
    stop();
  });

  it('ignores keys and clicks while disabled', () => {
    const { result, stop } = setup({ disabled: true });
    expect(result.listbox.onKeydown(key('ArrowDown'))).toBe(false);
    expect(result.listbox.select('Apple')).toBe(false);
    stop();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useCollection } from '../useCollection';
import { useListSelection } from '../useListSelection';
import { useTypeahead } from '../useTypeahead';

describe('useListSelection', () => {
  it('single toggle: selects, and deselects the selected value', () => {
    const { result, stop } = runComposable(() => useListSelection<string>());
    result.select('a');
    expect(result.value.value).toBe('a');
    result.select('a');
    expect(result.value.value).toBeUndefined();
    stop();
  });

  it('compares objects deeply by default, or by key', () => {
    const deep = runComposable(() => useListSelection<{ id: number }>({ defaultValue: { id: 1 } }));
    expect(deep.result.isSelected({ id: 1 })).toBe(true);
    deep.stop();
    const byId = runComposable(() => useListSelection<{ id: number; name: string }>({ defaultValue: { id: 1, name: 'old' }, by: 'id' }));
    expect(byId.result.isSelected({ id: 1, name: 'new' })).toBe(true);
    byId.stop();
  });

  it('multiple: toggles values; replace mode replaces unless extended', () => {
    const toggle = runComposable(() => useListSelection<string>({ multiple: true }));
    toggle.result.select('a');
    toggle.result.select('b');
    toggle.result.select('a');
    expect(toggle.result.value.value).toEqual(['b']);
    toggle.stop();

    const replace = runComposable(() => useListSelection<string>({ multiple: true, behavior: 'replace' }));
    replace.result.select('a');
    replace.result.select('b');
    expect(replace.result.value.value).toEqual(['b']);
    replace.result.select('c', undefined, true);
    expect(replace.result.value.value).toEqual(['b', 'c']);
    replace.stop();
  });

  it('selects a range in either direction', () => {
    const { result, stop } = runComposable(() => useListSelection<string>({ multiple: true }));
    result.selectRange(['a', 'b', 'c', 'd'], 'c', 'a');
    expect(result.value.value).toEqual(['a', 'b', 'c']);
    stop();
  });

  it('normalizes a single value given to a multiple selection', () => {
    const { result, stop } = runComposable(() => useListSelection<string>({ multiple: true, defaultValue: 'a' }));
    expect(result.value.value).toEqual(['a']);
    stop();
  });

  it('does not report a change to the same members in another order', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useListSelection<string>({ multiple: true, defaultValue: ['a', 'b'], onChange }));
    expect(result.set(['b', 'a'])).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
    stop();
  });
});

describe('useCollection', () => {
  it('lists items, enabled keys and data; removes items', () => {
    const { result, stop } = runComposable(() => useCollection<string, string>());
    const a = result.add({ key: () => 'a', data: () => 'Apple' });
    result.add({ key: () => 'b', disabled: () => true, data: () => 'Banana' });
    expect(result.items().map(i => [i.key, i.disabled, i.data])).toEqual([['a', false, 'Apple'], ['b', true, 'Banana']]);
    expect(result.enabledKeys()).toEqual(['a']);
    expect(result.find('b')?.data).toBe('Banana');
    a.remove();
    expect(result.enabledKeys()).toEqual([]);
    stop();
  });
});

describe('useTypeahead', () => {
  it('matches typed text and cycles one letter', () => {
    vi.useFakeTimers();
    const typeahead = useTypeahead({ items: () => ['Apple', 'Avocado', 'Banana'], text: s => s });
    expect(typeahead.type('a', undefined)).toBe('Apple');
    expect(typeahead.type('a', 'Apple')).toBe('Avocado');
    vi.advanceTimersByTime(1100);
    expect(typeahead.type('b', 'Avocado')).toBe('Banana');
    expect(typeahead.isTypeaheadKey({ key: 'x', ctrlKey: true, altKey: false, metaKey: false } as KeyboardEvent)).toBe(false);
    vi.useRealTimers();
  });
});

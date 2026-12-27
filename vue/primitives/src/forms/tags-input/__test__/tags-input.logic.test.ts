import { describe, expect, it, vi } from 'vitest';
import { nextTick, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useTagsInput } from '../composables/useTagsInput';
import { useTagsInputItem } from '../composables/useTagsInputItem';

describe('useTagsInput (logic)', () => {
  it('adds trimmed text, refuses empty text, duplicates and past max', () => {
    const onAdd = vi.fn();
    const onInvalid = vi.fn();
    const { result, stop } = runComposable(() => useTagsInput({ max: 2, onAdd, onInvalid }));
    expect(result.add('  a  ')).toBe(true);
    expect(result.add('   ')).toBe(false);
    expect(result.add('a')).toBe(false);
    expect(onInvalid).toHaveBeenLastCalledWith('a', 'duplicate');
    expect(result.add('b')).toBe(true);
    expect(result.add('c')).toBe(false);
    expect(onInvalid).toHaveBeenLastCalledWith('c', 'max');
    expect(result.tags.value).toEqual(['a', 'b']);
    expect(onAdd.mock.calls).toEqual([['a'], ['b']]);
    expect(result.invalid.value).toBe(true);
    stop();
  });

  it('removes by index and clears, reporting each tag', () => {
    const onRemove = vi.fn();
    const { result, stop } = runComposable(() => useTagsInput({ defaultValue: ['a', 'b', 'c'], onRemove }));
    expect(result.removeAt(1)).toBe(true);
    expect(result.removeAt(9)).toBe(false);
    expect(result.clear()).toBe(true);
    expect(result.clear()).toBe(false);
    expect(onRemove.mock.calls).toEqual([['b'], ['a'], ['c']]);
    stop();
  });

  it('refuses changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useTagsInput({ disabled, defaultValue: ['a'] }));
    expect(result.add('b')).toBe(false);
    expect(result.removeAt(0)).toBe(false);
    disabled.value = false;
    expect(result.add('b')).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref; null is none', () => {
    const model = ref<string[] | null>(null);
    const { result, stop } = runComposable(() => useTagsInput({ modelValue: model }));
    expect(result.tags.value).toEqual([]);
    result.add('x');
    expect(model.value).toEqual(['x']);
    model.value = ['y', 'z'];
    expect(result.tags.value).toEqual(['y', 'z']);
    stop();
  });

  it('object tags: made by convertValue, compared deeply and by text', () => {
    interface Person extends Record<string, unknown> { name: string }
    const { result, stop } = runComposable(() => useTagsInput<Person>({
      defaultValue: [{ name: 'ada' }],
      convertValue: name => ({ name }),
      displayValue: person => person.name,
    }));
    expect(result.add('ada')).toBe(false);
    expect(result.add('grace')).toBe(true);
    expect(result.tags.value).toEqual([{ name: 'ada' }, { name: 'grace' }]);
    expect(result.hiddenInputs.value).toEqual([]);
    stop();
  });

  it('object tags without convertValue are an error', () => {
    const { result, stop } = runComposable(() => useTagsInput<Record<string, unknown>>({ defaultValue: [{ id: 1 }] }));
    expect(() => result.add('x')).toThrow(/convertValue/);
    stop();
  });

  it('a form input per tag; one failing text input when required and empty', () => {
    const name = ref<string>();
    const required = ref(true);
    const { result, stop } = runComposable(() => useTagsInput<string | number>({ name, required, defaultValue: ['a', 2] }));
    expect(result.hasInput.value).toBe(false);
    name.value = 'tags';
    expect(result.hiddenInputs.value.map(input => [input.type, input.value])).toEqual([['hidden', 'a'], ['hidden', '2']]);
    result.clear();
    expect(result.hiddenInputs.value).toMatchObject([{ type: 'text', value: '', required: true, name: 'tags' }]);
    required.value = false;
    expect(result.hiddenInputs.value).toEqual([]);
    stop();
  });

  it('keeps the selection inside the tags as they shrink', async () => {
    const { result, stop } = runComposable(() => useTagsInput({ defaultValue: ['a', 'b', 'c'] }));
    result.selected.value = 2;
    result.removeAt(2);
    await nextTick();
    expect(result.selected.value).toBe(1);
    result.clear();
    await nextTick();
    expect(result.selected.value).toBeNull();
    stop();
  });
});

describe('useTagsInputItem (logic)', () => {
  it('finds its index by value, unless given one; removes itself unless disabled', () => {
    const { result: { tags, first, second }, stop } = runComposable(() => {
      const tags = useTagsInput({ defaultValue: ['a', 'b'], duplicate: true });
      const first = useTagsInputItem({ tags, value: 'b' });
      const second = useTagsInputItem({ tags, value: 'a', index: 0, disabled: true });
      return { tags, first, second };
    });
    expect(first.index.value).toBe(1);
    expect(first.parts.delete.value['aria-label']).toBe('Remove b');
    tags.selected.value = 1;
    expect(first.parts.item.value['data-state']).toBe('active');
    (second.parts.delete.value.onClick as (e: unknown) => void)({});
    expect(tags.tags.value).toEqual(['a', 'b']);
    (first.parts.delete.value.onClick as (e: unknown) => void)({});
    expect(tags.tags.value).toEqual(['a']);
    stop();
  });
});

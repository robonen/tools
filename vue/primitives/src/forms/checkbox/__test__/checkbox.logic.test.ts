import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useCheckbox } from '../composables/useCheckbox';
import { useCheckboxGroup } from '../composables/useCheckboxGroup';

const key = (k: string) => ({ key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, isComposing: false, preventDefault: vi.fn() }) as unknown as KeyboardEvent;

describe('useCheckbox (logic)', () => {
  it('toggles between false and true and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useCheckbox({ onChange }));
    expect(result.state.value).toBe(false);
    result.toggle({ source: 'user', reason: 'press' });
    expect(result.value.value).toBe(true);
    expect(result.checked.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'user', reason: 'press' }));
    stop();
  });

  it('goes from indeterminate to checked, and can be set back to indeterminate', () => {
    const { result, stop } = runComposable(() => useCheckbox({ defaultValue: 'indeterminate' }));
    expect(result.indeterminate.value).toBe(true);
    expect(result.parts.root.value['aria-checked']).toBe('mixed');
    result.toggle();
    expect(result.state.value).toBe(true);
    result.setChecked('indeterminate');
    expect(result.value.value).toBe('indeterminate');
    stop();
  });

  it('uses a string pair', () => {
    const { result, stop } = runComposable(() => useCheckbox<'yes' | 'no'>({ truthy: 'yes', falsy: 'no', defaultValue: 'no' }));
    result.toggle();
    expect(result.value.value).toBe('yes');
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref<boolean | 'indeterminate'>(false);
    const { result, stop } = runComposable(() => useCheckbox({ modelValue: model }));
    result.toggle();
    expect(model.value).toBe(true);
    model.value = 'indeterminate';
    expect(result.state.value).toBe('indeterminate');
    stop();
  });

  it('can be canceled before the change', () => {
    const { result, stop } = runComposable(() => useCheckbox({ onBeforeChange: (_, details) => details.cancel() }));
    expect(result.toggle()).toBe(false);
    expect(result.checked.value).toBe(false);
    stop();
  });

  it('refuses changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useCheckbox({ disabled }));
    expect(result.toggle()).toBe(false);
    disabled.value = false;
    expect(result.toggle()).toBe(true);
    stop();
  });

  it('blocks Enter on a native button and toggles on Space on any other root', () => {
    const native = runComposable(() => useCheckbox());
    const enter = key('Enter');
    (native.result.parts.root.value as { onKeydown: (e: KeyboardEvent) => void }).onKeydown(enter);
    expect(enter.preventDefault).toHaveBeenCalled();
    expect(native.result.checked.value).toBe(false);
    native.stop();

    const custom = runComposable(() => useCheckbox({ nativeButton: false }));
    const onKeydown = (custom.result.parts.root.value as { onKeydown: (e: KeyboardEvent) => void }).onKeydown;
    expect(custom.result.parts.root.value.tabindex).toBe(0);
    onKeydown(key('Enter'));
    expect(custom.result.checked.value).toBe(false);
    onKeydown(key(' '));
    expect(custom.result.checked.value).toBe(true);
    custom.stop();
  });

  it('lets the keymap bind Enter', () => {
    const { result, stop } = runComposable(() => useCheckbox({ nativeButton: false, keymap: { Enter: 'toggle' } }));
    (result.parts.root.value as { onKeydown: (e: KeyboardEvent) => void }).onKeydown(key('Enter'));
    expect(result.checked.value).toBe(true);
    stop();
  });

  it('describes the form input', () => {
    const { result, stop } = runComposable(() => useCheckbox({ name: 'terms', defaultValue: true }));
    expect(result.parts.input.value).toMatchObject({ type: 'checkbox', name: 'terms', value: 'true', checked: true });
    stop();
  });
});

describe('useCheckboxGroup (logic)', () => {
  function setup(options: Parameters<typeof useCheckboxGroup<string>>[0] = {}) {
    return runComposable(() => {
      const group = useCheckboxGroup<string>({ allValues: ['a', 'b', 'c'], ...options });
      const disabledB = ref(false);
      const boxes = {
        parent: useCheckbox({ group, parent: true }),
        a: useCheckbox({ group, value: 'a' }),
        b: useCheckbox({ group, value: 'b', disabled: disabledB }),
        c: useCheckbox({ group, value: 'c' }),
      };
      return { group, boxes, disabledB };
    });
  }

  it('derives membership and the parent state from the selection', () => {
    const { result, stop } = setup({ defaultValue: ['a'] });
    expect(result.boxes.a.checked.value).toBe(true);
    expect(result.boxes.b.checked.value).toBe(false);
    expect(result.boxes.parent.state.value).toBe('indeterminate');
    result.boxes.b.toggle();
    result.boxes.c.toggle();
    expect(result.group.value.value).toEqual(['a', 'b', 'c']);
    expect(result.boxes.parent.state.value).toBe(true);
    stop();
  });

  it('the parent checks all, then unchecks all, skipping disabled members', () => {
    const { result, stop } = setup();
    result.disabledB.value = true;
    result.boxes.parent.toggle();
    expect(result.group.value.value).toEqual(['a', 'c']);
    expect(result.boxes.parent.state.value).toBe('indeterminate');
    result.boxes.parent.toggle();
    expect(result.group.value.value).toEqual([]);
    stop();
  });

  it('keeps values outside allValues when the parent toggles', () => {
    const { result, stop } = setup({ defaultValue: ['x'] });
    result.boxes.parent.toggle();
    expect(result.group.value.value).toEqual(['a', 'b', 'c', 'x']);
    stop();
  });

  it('compares values with `by`', () => {
    const { result, stop } = runComposable(() => {
      const group = useCheckboxGroup<{ id: number; name?: string }>({ defaultValue: [{ id: 1, name: 'old' }], by: 'id' });
      return { group, box: useCheckbox({ group, value: { id: 1 } }) };
    });
    expect(result.box.checked.value).toBe(true);
    result.box.toggle();
    expect(result.group.value.value).toEqual([]);
    stop();
  });

  it('reports changes from members through the group', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ onChange });
    result.boxes.a.toggle({ reason: 'press', source: 'agent' });
    expect(onChange).toHaveBeenCalledWith(['a'], expect.objectContaining({ source: 'agent' }));
    stop();
  });

  it('disables every member', () => {
    const { result, stop } = setup({ disabled: true });
    expect(result.boxes.a.disabled.value).toBe(true);
    expect(result.boxes.a.toggle()).toBe(false);
    expect(result.group.parts.root.value).toMatchObject({ role: 'group', 'aria-disabled': true });
    stop();
  });

  it('gives members the group name and requires one of them', () => {
    const { result, stop } = setup({ name: 'letters', required: true });
    expect(result.boxes.a.parts.input.value).toMatchObject({ name: 'letters', value: 'a', required: true });
    expect(result.boxes.parent.hasInput.value).toBe(false);
    result.boxes.b.toggle();
    expect(result.boxes.a.parts.input.value.required).toBeUndefined();
    stop();
  });

  it('resets to its default only when it differs', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ defaultValue: ['a'], onChange });
    result.group.reset();
    expect(onChange).not.toHaveBeenCalled();
    result.boxes.c.toggle();
    result.group.reset();
    expect(result.group.value.value).toEqual(['a']);
    stop();
  });
});

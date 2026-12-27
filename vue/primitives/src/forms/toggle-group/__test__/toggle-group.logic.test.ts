import { describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useToggle } from '../../toggle/composables/useToggle';
import { useToggleGroup } from '../composables/useToggleGroup';

/** A group with toggles for `values`, each in its own scope like a component. */
function setup<V>(options: Parameters<typeof useToggleGroup<V>>[0], values: V[]) {
  return runComposable(() => {
    const group = useToggleGroup<V>(options);
    const toggles = values.map((value) => {
      const scope = effectScope();
      return scope.run(() => useToggle({ group, value }))!;
    });
    return { group, toggles };
  });
}

describe('useToggleGroup (logic)', () => {
  it('single: one value or none, pressing the one that is on clears it', () => {
    const onChange = vi.fn();
    const { result: { group, toggles: [a, b] }, stop } = setup<string>({ defaultValue: 'a', onChange }, ['a', 'b']);
    expect(a!.pressed.value).toBe(true);
    b!.toggle({ source: 'user', reason: 'press' });
    expect(group.value.value).toBe('b');
    expect(a!.pressed.value).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith('b', expect.objectContaining({ reason: 'press', source: 'user' }));
    b!.toggle();
    expect(group.value.value).toBeUndefined();
    stop();
  });

  it('multiple: an array, each value on its own', () => {
    const { result: { group, toggles: [a, b] }, stop } = setup<string>({ multiple: true, defaultValue: ['a'] }, ['a', 'b']);
    b!.toggle();
    expect(group.value.value).toEqual(['a', 'b']);
    a!.toggle();
    expect(group.value.value).toEqual(['b']);
    stop();
  });

  it('compares values deeply by default, or with by', () => {
    const { result: { toggles: [one] }, stop } = setup<{ id: number }>({ defaultValue: { id: 1 } }, [{ id: 1 }]);
    expect(one!.pressed.value).toBe(true);
    stop();

    const byId = setup<{ id: number; label: string }>({ defaultValue: { id: 2, label: 'old' }, by: 'id' }, [{ id: 2, label: 'new' }]);
    expect(byId.result.toggles[0]!.pressed.value).toBe(true);
    byId.stop();
  });

  it('follows and writes back a controlling ref, cleared through the group', () => {
    const model = ref<string | undefined>('a');
    const { result: { group, toggles: [a, b] }, stop } = setup<string>({ modelValue: model }, ['a', 'b']);
    expect(a!.pressed.value).toBe(true);
    model.value = 'b';
    expect(b!.pressed.value).toBe(true);
    // `undefined` from outside means "uncontrolled" (useControllable): clearing goes through the group.
    group.setValue(undefined);
    expect(model.value).toBeUndefined();
    expect(b!.pressed.value).toBe(false);
    a!.toggle();
    expect(model.value).toBe('a');
    stop();
  });

  it('refuses changes while the group or the toggle is disabled', () => {
    const disabled = ref(true);
    const { result: { group, toggles: [a] }, stop } = setup<string>({ disabled }, ['a']);
    expect(a!.toggle()).toBe(false);
    expect(group.setValue('a')).toBe(false);
    disabled.value = false;
    expect(a!.toggle()).toBe(true);
    stop();
  });

  it('describes radios in a radio group, toggle buttons in a group', () => {
    const multiple = ref(false);
    const { result: { group, toggles: [a] }, stop } = setup<string>({ multiple, defaultValue: 'a' }, ['a']);
    expect(group.parts.root.value).toMatchObject({ role: 'radiogroup', 'aria-orientation': 'horizontal', 'data-orientation': 'horizontal' });
    expect(a!.parts.root.value).toMatchObject({ role: 'radio', 'aria-checked': true, 'aria-pressed': undefined });
    multiple.value = true;
    expect(group.parts.root.value).toMatchObject({ role: 'group', 'aria-orientation': undefined });
    expect(a!.parts.root.value).toMatchObject({ role: undefined, 'aria-checked': undefined, 'aria-pressed': true });
    stop();
  });

  it('gives every toggle a form input under the group name, required while none is on', () => {
    const { result: { group, toggles: [a, b] }, stop } = setup<string>({ multiple: true, name: 'marks', required: true }, ['a', 'b']);
    expect(a!.hasInput.value).toBe(true);
    expect(a!.parts.input.value).toMatchObject({ name: 'marks', value: 'a', checked: false, required: true });
    b!.toggle();
    expect(a!.parts.input.value.required).toBeUndefined();
    expect(b!.parts.input.value).toMatchObject({ value: 'b', checked: true });
    group.reset();
    expect(group.value.value).toEqual([]);
    stop();
  });

  it('turns roving focus off on request', () => {
    const roving = ref(true);
    const { result: { toggles: [a] }, stop } = setup<string>({ rovingFocus: roving }, ['a']);
    expect(a!.parts.root.value.tabindex).toBe(0);
    roving.value = false;
    expect(a!.parts.root.value.tabindex).toBeUndefined();
    expect(a!.parts.root.value.onFocus).toBeUndefined();
    stop();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { effectScope, ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useRadio } from '../composables/useRadio';
import { useRadioGroup } from '../composables/useRadioGroup';

/** A group with radios for `values`, each in its own scope like a component. */
function setup<V>(options: Parameters<typeof useRadioGroup<V>>[0], values: V[], disabled: V[] = []) {
  return runComposable(() => {
    const group = useRadioGroup<V>(options);
    const radios = values.map((value) => {
      const scope = effectScope();
      return scope.run(() => useRadio({ group, value, disabled: disabled.includes(value) }))!;
    });
    return { group, radios };
  });
}

describe('useRadioGroup (logic)', () => {
  it('checks one value; checking the checked one again changes nothing', () => {
    const onChange = vi.fn();
    const { result: { group, radios: [a, b] }, stop } = setup<string>({ defaultValue: 'a', onChange }, ['a', 'b']);
    expect(a!.checked.value).toBe(true);
    expect(a!.state.value).toBe('checked');
    expect(b!.select({ source: 'user', reason: 'press' })).toBe(true);
    expect(group.value.value).toBe('b');
    expect(a!.checked.value).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith('b', expect.objectContaining({ reason: 'press', source: 'user' }));
    expect(b!.select()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
  });

  it('unchecks only the checked radio, which clears the value', () => {
    const { result: { group, radios: [a, b] }, stop } = setup<string>({ defaultValue: 'a' }, ['a', 'b']);
    expect(b!.setChecked(false)).toBe(false);
    expect(group.value.value).toBe('a');
    expect(a!.setChecked(false)).toBe(true);
    expect(group.value.value).toBeUndefined();
    expect(group.hasValue()).toBe(false);
    stop();
  });

  it('compares values deeply by default, or with by', () => {
    const { result: { radios: [one] }, stop } = setup<{ id: number }>({ defaultValue: { id: 1 } }, [{ id: 1 }]);
    expect(one!.checked.value).toBe(true);
    stop();

    const byId = setup<{ id: number; label: string }>({ defaultValue: { id: 2, label: 'old' }, by: 'id' }, [{ id: 2, label: 'new' }]);
    expect(byId.result.radios[0]!.checked.value).toBe(true);
    byId.stop();
  });

  it('follows and writes back a controlling ref, cleared through the group', () => {
    const model = ref<string | undefined>('a');
    const { result: { group, radios: [a, b] }, stop } = setup<string>({ modelValue: model }, ['a', 'b']);
    model.value = 'b';
    expect(b!.checked.value).toBe(true);
    a!.select();
    expect(model.value).toBe('a');
    // `undefined` from outside means "uncontrolled" (useControllable): clearing goes through the group.
    group.setValue(undefined);
    expect(model.value).toBeUndefined();
    stop();
  });

  it('a disabled group or radio is not checked', () => {
    const disabled = ref(true);
    const { result: { group, radios: [a, b, c] }, stop } = setup<string>({ defaultValue: 'a', disabled }, ['a', 'b', 'c'], ['c']);
    expect(b!.disabled.value).toBe(true);
    expect(b!.select()).toBe(false);
    expect(group.setValue('b')).toBe(false);
    disabled.value = false;
    expect(c!.select()).toBe(false);
    expect(b!.select()).toBe(true);
    expect(a!.checked.value).toBe(false);
    stop();
  });

  it('a canceled change keeps the value', () => {
    const { result: { group, radios: [, b] }, stop } = setup<string>({ defaultValue: 'a', onBeforeChange: (_, details) => details.cancel() }, ['a', 'b']);
    expect(b!.select()).toBe(false);
    expect(group.value.value).toBe('a');
    stop();
  });

  it('reset restores the default', () => {
    const { result: { group, radios: [, b] }, stop } = setup<string>({ defaultValue: 'a', name: 'plan' }, ['a', 'b']);
    expect(b!.hasInput.value).toBe(true);
    b!.select();
    group.reset();
    expect(group.value.value).toBe('a');
    stop();
  });
});

describe('useRadio (logic, on its own)', () => {
  it('a selection checks it for good; code can uncheck it', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useRadio({ onChange }));
    expect(result.checked.value).toBe(false);
    expect(result.select()).toBe(true);
    expect(result.select()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(result.setChecked(false)).toBe(true);
    expect(result.checked.value).toBe(false);
    stop();
  });

  it('follows a controlling ref and stays put while disabled', () => {
    const model = ref(false);
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useRadio({ modelValue: model, disabled }));
    expect(result.select()).toBe(false);
    disabled.value = false;
    result.select();
    expect(model.value).toBe(true);
    model.value = false;
    expect(result.checked.value).toBe(false);
    stop();
  });

  it('renders a form input only with a name', () => {
    const name = ref<string>();
    const { result, stop } = runComposable(() => useRadio({ name }));
    expect(result.hasInput.value).toBe(false);
    name.value = 'terms';
    expect(result.hasInput.value).toBe(true);
    stop();
  });
});

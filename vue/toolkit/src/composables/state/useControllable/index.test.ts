import { describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick, readonly, ref } from 'vue';
import { createChangeDetails, useControllable } from '.';

const flushMicrotasks = () => new Promise<void>(resolve => queueMicrotask(resolve));

describe(useControllable, () => {
  it('keeps its own state while uncontrolled', () => {
    const { value, isControlled, set } = useControllable({ defaultValue: 1 });
    expect(value.value).toBe(1);
    expect(isControlled.value).toBeFalsy();
    expect(set(2)).toBeTruthy();
    expect(value.value).toBe(2);
  });

  it('follows the controlled value', async () => {
    const prop = ref<number | undefined>(5);
    const { value, isControlled } = useControllable({ value: () => prop.value, defaultValue: 0 });
    expect(value.value).toBe(5);
    expect(isControlled.value).toBeTruthy();
    prop.value = 7;
    expect(value.value).toBe(7);
  });

  it('becomes uncontrolled when the value turns undefined, keeping the last value', () => {
    const prop = ref<number | undefined>(5);
    const { value, isControlled, set } = useControllable({ value: () => prop.value, defaultValue: 0 });
    prop.value = undefined;
    expect(isControlled.value).toBeFalsy();
    expect(value.value).toBe(5);
    set(6);
    expect(value.value).toBe(6);
  });

  it('applies a burst of changes synchronously, without waiting for the owner', () => {
    const prop = ref<string | undefined>('');
    const seen: string[] = [];
    const { value, set } = useControllable({
      value: () => prop.value,
      defaultValue: '',
      onChange: v => seen.push(v),
    });
    set(`${value.value}a`);
    set(`${value.value}b`);
    set(`${value.value}c`);
    expect(value.value).toBe('abc');
    expect(seen).toEqual(['a', 'ab', 'abc']);
  });

  it('rolls back a change the owner does not accept', async () => {
    const { value, set } = useControllable({ value: () => false, defaultValue: false });
    set(true);
    expect(value.value).toBeTruthy();
    await flushMicrotasks();
    expect(value.value).toBeFalsy();
  });

  it('keeps a change the owner accepts', async () => {
    const prop = ref(false);
    const { value, set } = useControllable({
      value: () => prop.value,
      defaultValue: false,
      onChange: (v) => { prop.value = v; },
    });
    set(true);
    await flushMicrotasks();
    expect(value.value).toBeTruthy();
  });

  it('writes a writable ref back', () => {
    const model = ref(false);
    const { value, set } = useControllable({ value: model, defaultValue: false });
    set(true);
    expect(model.value).toBeTruthy();
    expect(value.value).toBeTruthy();
  });

  it('does not write a readonly ref', async () => {
    const model = ref(false);
    const { value, set } = useControllable({ value: readonly(model), defaultValue: false });
    set(true);
    expect(model.value).toBeFalsy();
    await flushMicrotasks();
    expect(value.value).toBeFalsy();
  });

  it('passes change details and lets onBeforeChange cancel', () => {
    const onChange = vi.fn();
    const { value, set } = useControllable<number, 'press'>({
      defaultValue: 0,
      onBeforeChange: (next, details) => {
        if (next > 10)
          details.cancel();
      },
      onChange,
    });
    expect(set(20, { reason: 'press', source: 'user' })).toBeFalsy();
    expect(value.value).toBe(0);
    expect(onChange).not.toHaveBeenCalled();

    set(3, { reason: 'press', source: 'agent' });
    const details = onChange.mock.calls[0]![1];
    expect(details).toMatchObject({ reason: 'press', source: 'agent', isCanceled: false });
  });

  it('ignores a set to an equal value', () => {
    const onChange = vi.fn();
    const { set } = useControllable({ defaultValue: [1, 2], equals: (a, b) => a.join() === b.join(), onChange });
    expect(set([1, 2])).toBeFalsy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the identity of object values', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const { value, set } = useControllable({ defaultValue: a });
    expect(value.value).toBe(a);
    set(b);
    expect(value.value).toBe(b);
  });

  it('exposes the value read-only', () => {
    const { value } = useControllable({ defaultValue: 1 });
    // @ts-expect-error the returned ref is read-only
    value.value = 2;
    expect(value.value).toBe(1);
  });

  it('stops following the controlled value when its scope is disposed', async () => {
    const prop = ref(1);
    const scope = effectScope();
    const result = scope.run(() => useControllable({ value: () => prop.value, defaultValue: 0 }))!;
    scope.stop();
    prop.value = 2;
    await nextTick();
    expect(result.value.value).toBe(1);
  });
});

describe(createChangeDetails, () => {
  it('defaults to an api change and can be canceled', () => {
    const details = createChangeDetails();
    expect(details).toMatchObject({ reason: 'api', source: 'api', isCanceled: false });
    details.cancel();
    expect(details.isCanceled).toBeTruthy();
  });
});

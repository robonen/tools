import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { createAgent } from '../../../../src/core/agent';
import { runComposable } from '../../composable';
import { useSampleSwitch } from './composables/useSampleSwitch';

describe('useSampleSwitch (logic)', () => {
  it('toggles and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = runComposable(() => useSampleSwitch({ onChange }));
    result.setChecked(true);
    expect(result.checked.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith(true, expect.objectContaining({ source: 'user', reason: 'press' }));
    expect(result.parts.root.value).toMatchObject({ role: 'switch', 'aria-checked': true, 'data-state': 'checked' });
    stop();
  });

  it('ignores changes while disabled', () => {
    const disabled = ref(true);
    const { result, stop } = runComposable(() => useSampleSwitch({ disabled }));
    expect(result.setChecked(true)).toBe(false);
    expect(result.parts.root.value).toMatchObject({ disabled: true, 'data-disabled': '' });
    disabled.value = false;
    expect(result.setChecked(true)).toBe(true);
    stop();
  });

  it('follows and writes back a controlling ref', () => {
    const model = ref(false);
    const { result, stop } = runComposable(() => useSampleSwitch({ modelValue: model }));
    result.setChecked(true);
    expect(model.value).toBe(true);
    model.value = false;
    expect(result.checked.value).toBe(false);
    stop();
  });

  it('gives a stable id to the root part', () => {
    const { result, stop } = runComposable(() => useSampleSwitch());
    expect(result.parts.root.value.id).toMatch(/^sample-switch-/);
    stop();
  });

  it('registers with an agent only while it is installed, and not without a DOM', () => {
    const agent = createAgent();
    const { stop } = runComposable(() => useSampleSwitch(), [agent]);
    // No document in Node: the agent installs nothing, so nothing is registered.
    expect(agent.snapshot()).toEqual([]);
    stop();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { useTabs } from '../composables/useTabs';
import { useTabsContent } from '../composables/useTabsContent';
import { useTabsTrigger } from '../composables/useTabsTrigger';

function setup(options: Parameters<typeof useTabs<string>>[0] = {}) {
  return runComposable(() => {
    const tabs = useTabs<string>({ defaultValue: 'a', id: 't', ...options });
    const lockB = ref(false);
    return {
      tabs,
      lockB,
      a: useTabsTrigger({ tabs, value: 'a' }),
      b: useTabsTrigger({ tabs, value: 'b', disabled: lockB }),
      panelA: useTabsContent({ tabs, value: 'a' }),
      panelB: useTabsContent({ tabs, value: 'b' }),
    };
  });
}

describe('useTabs (logic)', () => {
  it('selects and reports the change', () => {
    const onChange = vi.fn();
    const { result, stop } = setup({ onChange });
    expect(result.a.selected.value).toBe(true);
    result.tabs.select('b', { reason: 'press', source: 'user' });
    expect(result.tabs.value.value).toBe('b');
    expect(result.b.selected.value).toBe(true);
    expect(onChange).toHaveBeenCalledWith('b', expect.objectContaining({ reason: 'press' }));
    stop();
  });

  it('follows and writes back a controlling ref, and can be canceled', () => {
    const model = ref('a');
    const { result, stop } = setup({ modelValue: model, onBeforeChange: (value, details) => value === 'c' && details.cancel() });
    result.tabs.select('b');
    expect(model.value).toBe('b');
    expect(result.tabs.select('c')).toBe(false);
    model.value = 'a';
    expect(result.a.selected.value).toBe(true);
    stop();
  });

  it('wires ids between a tab and its rendered panel', () => {
    const { result, stop } = setup();
    expect(result.a.parts.trigger.value).toMatchObject({ id: 't-tab-a', role: 'tab', 'aria-selected': true, 'aria-controls': 't-panel-a', tabindex: 0, 'data-state': 'active' });
    expect(result.b.parts.trigger.value).toMatchObject({ 'aria-selected': false, 'aria-controls': undefined, tabindex: -1 });
    expect(result.panelA.parts.content.value).toMatchObject({ id: 't-panel-a', role: 'tabpanel', 'aria-labelledby': 't-tab-a', hidden: undefined });
    expect(result.panelB.rendered.value).toBe(false);
    stop();
  });

  it('keeps inactive panels rendered and hidden without unmountOnHide', () => {
    const { result, stop } = setup({ unmountOnHide: false });
    expect(result.panelB.rendered.value).toBe(true);
    expect(result.panelB.parts.content.value.hidden).toBe(true);
    expect(result.b.parts.trigger.value['aria-controls']).toBe('t-panel-b');
    stop();
  });

  it('switches the motion off for the panel selected from the start', () => {
    const { result, stop } = setup();
    expect(result.panelA.parts.content.value.style).toEqual({ animationName: 'none', transitionDuration: '0s' });
    expect(result.panelB.parts.content.value.style).toBeUndefined();
    result.tabs.select('b');
    expect(result.panelA.parts.content.value.style).toBeUndefined();
    stop();
  });

  it('refuses changes while disabled, and disables every tab', () => {
    const { result, stop } = setup({ disabled: true });
    expect(result.tabs.select('b')).toBe(false);
    expect(result.a.parts.trigger.value).toMatchObject({ disabled: true, 'data-disabled': '' });
    stop();
  });

  it('moves the tab stop off a disabled selected tab', () => {
    const { result, stop } = setup({ defaultValue: 'b' });
    expect(result.tabs.roving.tabStop.value).toBe('b');
    result.lockB.value = true;
    expect(result.tabs.roving.tabStop.value).toBe('a');
    stop();
  });
});

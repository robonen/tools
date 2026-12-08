import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { defineComponent, h, nextTick, shallowRef } from 'vue';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '..';
import { provideConfig } from '../../../utilities/config-provider';

// VDOM-only API details. Behavior shared by every usage and both renderers is in tabs.spec.ts.

const mounted: Array<{ unmount: () => void }> = [];
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount());
  document.body.innerHTML = '';
});

function tabs(rootProps: Record<string, unknown>, values: Array<string | number> = [1, 2, 3], contentProps: Record<string, unknown> = {}) {
  return () => h(TabsRoot, rootProps, () => [
    h(TabsList, { 'aria-label': 'Tabs' }, () => values.map(value => h(TabsTrigger, { key: value, value }, () => `Tab ${value}`))),
    ...values.map(value => h(TabsContent, { key: value, value, ...contentProps }, () => `Panel ${value}`)),
  ]);
}

describe('tabs components', () => {
  it('keeps numeric values numeric', async () => {
    const emitted: unknown[] = [];
    const w = mount(defineComponent({ setup: () => tabs({ defaultValue: 1, 'onUpdate:modelValue': (v: unknown) => emitted.push(v) }) }), { attachTo: document.body });
    mounted.push(w);
    (document.querySelectorAll<HTMLElement>('[role="tab"]')[2]!).click();
    await nextTick();
    expect(emitted).toEqual([3]);
  });

  it('takes the reading direction from ConfigProvider', async () => {
    const w = mount(defineComponent({
      setup() {
        provideConfig({ dir: 'rtl' });
        return tabs({ defaultValue: 'a' }, ['a', 'b', 'c']);
      },
    }), { attachTo: document.body });
    mounted.push(w);
    expect(w.element.getAttribute('dir')).toBe('rtl');
    document.querySelector<HTMLElement>('[role="tab"]')!.focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement!.textContent).toBe('Tab b');
  });

  it('exposes the selected value', async () => {
    const root = shallowRef<{ value: string }>();
    const w = mount(defineComponent({ setup: () => () => h(TabsRoot, { ref: root, defaultValue: 'a' }, () => h(TabsList, () => [h(TabsTrigger, { value: 'a' }, () => 'A'), h(TabsTrigger, { value: 'b' }, () => 'B')])) }), { attachTo: document.body });
    mounted.push(w);
    expect(root.value!.value).toBe('a');
    document.querySelectorAll<HTMLElement>('[role="tab"]')[1]!.click();
    await nextTick();
    expect(root.value!.value).toBe('b');
  });

  it('keeps forced panels rendered and hidden', () => {
    const w = mount(defineComponent({ setup: () => tabs({ defaultValue: 1 }, [1, 2], { forceMount: true }) }), { attachTo: document.body });
    mounted.push(w);
    const panels = document.querySelectorAll<HTMLElement>('[role="tabpanel"]');
    expect(panels).toHaveLength(2);
    expect([...panels].map(panel => panel.hidden)).toEqual([false, true]);
  });
});

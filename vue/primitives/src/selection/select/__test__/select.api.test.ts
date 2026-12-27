import type { SelectItemSelectEvent } from '../index';
import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  SelectContent,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from '../index';

const wrappers: Array<ReturnType<typeof mount>> = [];
afterEach(() => {
  while (wrappers.length > 0)
    wrappers.pop()!.unmount();
});

describe('Select (VDOM component API)', () => {
  it('flips popper content above a trigger pinned to the bottom of the viewport', async () => {
    const w = mount(defineComponent({
      setup: () => () => h('div', { style: 'position: fixed; left: 0; bottom: 0;' }, [
        h(SelectRoot, { defaultOpen: true }, () => [
          h(SelectTrigger, { 'aria-label': 'Bottom select' }, () => 'Open'),
          h(SelectContent, { position: 'popper', sideOffset: 4 }, () =>
            h(SelectViewport, null, () =>
              h(SelectItem, { value: 'a', style: 'display: block; width: 160px; height: 200px;' }, () =>
                h(SelectItemText, null, () => 'Alpha')))),
        ]),
      ]),
    }), { attachTo: document.body });
    wrappers.push(w);

    await vi.waitFor(() => {
      const content = document.querySelector<HTMLElement>('[role="listbox"]');
      expect(content).toBeTruthy();
      expect(content!.getAttribute('data-side')).toBe('top');
      expect(content!.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    });
  });

  it('compares object values via by, persists live SelectItemText label after closing without items prop, and cancels on @select.preventDefault()', async () => {
    interface Org { id: number; name: string }
    const org1: Org = { id: 1, name: 'Core' };
    const org2: Org = { id: 2, name: 'Labs' };
    const chosen = ref<Org | undefined>();
    const veto = ref(true);

    const w = mount(defineComponent({
      setup() {
        return () => h(SelectRoot, {
          modelValue: chosen.value as never,
          by: 'id',
          'onUpdate:modelValue': (v: unknown) => { chosen.value = v as Org | undefined; },
        }, () => [
          h(SelectTrigger, { 'aria-label': 'Organization' }, () => h(SelectValue, { placeholder: 'Select org' })),
          h(SelectPortal, null, () =>
            h(SelectContent, { position: 'popper' }, () =>
              h(SelectViewport, null, () => [
                h(SelectItem, {
                  value: org1 as never,
                  onSelect: (e: SelectItemSelectEvent) => {
                    if (veto.value)
                      e.preventDefault();
                  },
                }, () => h(SelectItemText, null, () => org1.name)),
                h(SelectItem, { value: org2 as never }, () => h(SelectItemText, null, () => org2.name)),
              ]))),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);

    const trigger = document.querySelector<HTMLElement>('[role="combobox"]')!;
    trigger.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerType: 'mouse' }));
    await nextTick();
    await nextTick();

    const options = document.querySelectorAll<HTMLElement>('[role="option"]');
    // First click on org1 is vetoed -> stays open and unselected.
    options[0]!.click();
    await nextTick();
    expect(chosen.value).toBeUndefined();
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();

    // Selecting org2 commits, closes popup, and persists 'Labs' in SelectValue even without :items!
    options[1]!.click();
    await nextTick();
    await nextTick();
    expect(chosen.value).toEqual(org2);
    expect(trigger.textContent).toContain('Labs');
  });

  it('places item-aligned panel cleanly when modelValue matches nothing or option list is empty', async () => {
    const w = mount(defineComponent({
      setup: () => () => h(SelectRoot, { defaultOpen: true, modelValue: 'missing' }, () => [
        h(SelectTrigger, { 'aria-label': 'Empty' }, () => h(SelectValue, { placeholder: 'Pick' })),
        h(SelectPortal, null, () =>
          h(SelectContent, { position: 'item-aligned' }, () =>
            h(SelectViewport))),
      ]),
    }), { attachTo: document.body });
    wrappers.push(w);

    await vi.waitFor(() => {
      const wrapper = document.querySelector<HTMLElement>('[data-primitives-select-content-wrapper]');
      expect(wrapper).toBeTruthy();
      expect(wrapper!.style.top).not.toBe('');
      expect(wrapper!.style.left).not.toBe('');
    });
  });

  it('syncs autofill input on hidden <select> and bubbles native change events to enclosing <form>', async () => {
    const chosen = ref<string | undefined>('apple');
    let formChangeCount = 0;

    const w = mount(defineComponent({
      setup() {
        return () => h('form', {
          onChange: () => { formChangeCount++; },
        }, [
          h(SelectRoot, {
            name: 'fruit',
            items: [
              { value: 'apple', label: 'Apple' },
              { value: 'banana', label: 'Banana' },
            ],
            modelValue: chosen.value,
            'onUpdate:modelValue': (v: unknown) => { chosen.value = v as string | undefined; },
          }, () => h(SelectTrigger, { 'aria-label': 'Fruit' }, () => h(SelectValue))),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);
    await nextTick();

    const nativeSelect = w.find('select[name="fruit"]').element as HTMLSelectElement;
    expect(nativeSelect).toBeTruthy();
    expect(nativeSelect.options).toHaveLength(3); // empty placeholder option + 2 items

    // Programmatic model update bubbles a native `change` event on <select>.
    chosen.value = 'banana';
    await nextTick();
    await nextTick();
    expect(formChangeCount).toBe(1);

    // Simulated browser autofill (`input` event on native <select>) updates v-model.
    nativeSelect.value = 'apple';
    nativeSelect.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(chosen.value).toBe('apple');
  });
});

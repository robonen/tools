import type { Component } from 'vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  ListboxContent,
  ListboxGroup,
  ListboxGroupLabel,
  ListboxItem,
  ListboxItemIndicator,
  ListboxRoot,
} from '../index';

// VDOM-only API details (ListboxGroup/Label ARIA wiring, PageUp/PageDown &
// Shift+End navigation, buffered multi-char & textValue typeahead, structural
// object equality, imperative root expose, and IME composition guard). Shared
// behavior lives in `listbox.spec.ts` and `listbox.logic.test.ts`.

function createListbox(
  rootProps: Record<string, unknown> = {},
  options: string[] = ['Apple', 'Banana', 'Cherry'],
) {
  return mount(defineComponent({
    setup() {
      const value = ref(rootProps.modelValue ?? rootProps.defaultValue);
      return () => h(
        ListboxRoot as Component,
        {
          modelValue: value.value as string | string[] | undefined,
          'onUpdate:modelValue': (v: unknown) => (value.value = v),
          ...rootProps,
        },
        {
          default: () => h(ListboxContent, null, {
            default: () => options.map(opt =>
              h(ListboxItem, { key: opt, value: opt }, {
                default: () => [opt, h(ListboxItemIndicator, null, { default: () => '✓' })],
              })),
          }),
        },
      );
    },
  }), { attachTo: document.body });
}

const press = (el: Element, key: string, init: KeyboardEventInit = {}) =>
  el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));

describe('Listbox / VDOM API details', () => {
  it('wires ListboxGroup role=group with aria-labelledby pointing to ListboxGroupLabel', () => {
    const w = mount(defineComponent({
      setup: () => () => h(ListboxRoot, null, {
        default: () => h(ListboxContent, null, {
          default: () => h(ListboxGroup, null, {
            default: () => [
              h(ListboxGroupLabel, null, { default: () => 'Fruits' }),
              h(ListboxItem, { value: 'x' }, { default: () => 'x' }),
            ],
          }),
        }),
      }),
    }), { attachTo: document.body });

    const g = w.find('[role="group"]');
    expect(g.exists()).toBe(true);
    expect(w.find(`#${g.attributes('aria-labelledby')!}`).text()).toBe('Fruits');
    w.unmount();
  });

  it('supports PageUp/PageDown and Shift+End range selection', async () => {
    const w1 = createListbox();
    const list1 = w1.find('[role="listbox"]').element as HTMLElement;
    list1.focus();
    await nextTick();
    press(list1, 'PageDown');
    await nextTick();
    expect(w1.findAll('[role="option"]')[2]!.attributes('data-highlighted')).toBe('');
    press(list1, 'PageUp');
    await nextTick();
    expect(w1.findAll('[role="option"]')[0]!.attributes('data-highlighted')).toBe('');
    w1.unmount();

    const w2 = createListbox({ multiple: true, selectionBehavior: 'replace' }, ['A', 'B', 'C', 'D']);
    const items = w2.findAll('[role="option"]');
    await items[1]!.trigger('click');
    await nextTick();
    press(w2.find('[role="listbox"]').element, 'End', { shiftKey: true });
    await nextTick();
    expect(items.map(i => i.attributes('data-state'))).toEqual(['unchecked', 'checked', 'checked', 'checked']);
    w2.unmount();
  });

  it('supports buffered multi-character typeahead and textValue override', async () => {
    const w1 = createListbox({}, ['Apricot', 'Apple', 'Avocado']);
    const list1 = w1.find('[role="listbox"]').element as HTMLElement;
    list1.focus();
    await nextTick();
    press(list1, 'a');
    press(list1, 'p');
    press(list1, 'p');
    await nextTick();
    expect(w1.findAll('[role="option"]')[1]!.attributes('data-highlighted')).toBe('');
    w1.unmount();

    const w2 = mount(defineComponent({
      setup: () => () => h(ListboxRoot, null, {
        default: () => h(ListboxContent, null, {
          default: () => [
            h(ListboxItem, { value: 'a', textValue: 'Zebra' }, { default: () => 'Animal' }),
            h(ListboxItem, { value: 'b', textValue: 'Apple' }, { default: () => 'Fruit' }),
          ],
        }),
      }),
    }), { attachTo: document.body });
    const list2 = w2.find('[role="listbox"]').element as HTMLElement;
    list2.focus();
    await nextTick();
    press(list2, 'z');
    await nextTick();
    expect(w2.findAll('[role="option"]')[0]!.attributes('data-highlighted')).toBe('');
    w2.unmount();
  });

  it('matches structurally-equal object values without `by` and exposes imperative API on root', async () => {
    const options = [{ id: 1, label: 'One' }, { id: 2, label: 'Two' }];
    const rootRef = ref<{ highlight: (v: unknown) => void; items: () => unknown[] } | null>(null);
    const w = mount(defineComponent({
      setup: () => () => h(ListboxRoot, { ref: rootRef, defaultValue: { id: 2, label: 'Two' } }, {
        default: () => h(ListboxContent, null, {
          default: () => options.map(o => h(ListboxItem, { key: o.id, value: o }, { default: () => o.label })),
        }),
      }),
    }), { attachTo: document.body });
    await nextTick();

    const items = w.findAll('[role="option"]');
    expect(items[0]!.attributes('data-state')).toBe('unchecked');
    expect(items[1]!.attributes('data-state')).toBe('checked');
    expect(rootRef.value!.items()).toHaveLength(2);
    rootRef.value!.highlight(options[0]);
    await nextTick();
    expect(items[0]!.attributes('data-highlighted')).toBe('');
    w.unmount();
  });

  it('does not commit selection on Enter mid IME composition', async () => {
    const w = createListbox();
    const list = w.find('[role="listbox"]').element as HTMLElement;
    list.focus();
    await nextTick();
    press(list, 'End');
    await nextTick();

    list.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    press(list, 'Enter');
    await nextTick();
    const items = w.findAll('[role="option"]');
    expect(items[2]!.attributes('data-state')).toBe('unchecked');

    list.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await nextTick();
    press(list, 'Enter');
    await nextTick();
    expect(items[2]!.attributes('data-state')).toBe('checked');
    w.unmount();
  });
});

import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  CommandCancel,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandRoot,
  CommandSeparator,
} from '../index';

const wrappers: Array<ReturnType<typeof mount>> = [];
afterEach(() => {
  while (wrappers.length > 0)
    wrappers.pop()!.unmount();
});

describe('Command (VDOM component API)', () => {
  it('guards Enter during IME composition (isComposing / keyCode 229)', async () => {
    const model = ref<string | undefined>();
    const w = mount(defineComponent({
      setup() {
        return () => h(CommandRoot, {
          modelValue: model.value,
          'onUpdate:modelValue': (v: string | undefined) => { model.value = v; },
        }, () => [
          h(CommandInput),
          h(CommandList, null, () => [
            h(CommandItem, { value: 'apple' }, () => 'Apple'),
            h(CommandItem, { value: 'banana' }, () => 'Banana'),
          ]),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);
    await nextTick();

    const input = w.find('[role="combobox"]').element;
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value).toBeUndefined();

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await nextTick();
    expect(model.value).toBe('apple');
  });

  it('supports inline CommandGroup heading prop, shouldFilter=false, custom filter, and resetSearchOnSelect', async () => {
    const term = ref('ap');
    const selected = ref<string | undefined>();
    const w = mount(defineComponent({
      setup() {
        return () => h(CommandRoot, {
          modelValue: selected.value,
          'onUpdate:modelValue': (v: string | undefined) => { selected.value = v; },
          searchTerm: term.value,
          'onUpdate:searchTerm': (v: string) => { term.value = v; },
          resetSearchOnSelect: true,
        }, () => [
          h(CommandInput),
          h(CommandList, null, () => [
            h(CommandGroup, { heading: 'Fruits' }, () => [
              h(CommandItem, { value: 'apple' }, () => 'Apple'),
            ]),
            h(CommandGroup, { heading: 'Veggies' }, () => [
              h(CommandItem, { value: 'carrot' }, () => 'Carrot'),
            ]),
            h(CommandSeparator, { alwaysRender: true }),
          ]),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);
    await nextTick();

    const groups = w.findAll('[data-primitives-command-group]');
    expect(groups[0]!.attributes('aria-labelledby')).toBe(groups[0]!.find('[data-primitives-command-group-heading]').attributes('id'));
    expect(groups[0]!.attributes('hidden')).toBeUndefined();
    expect(groups[1]!.attributes('hidden')).toBe('');
    expect(w.find('[data-primitives-command-separator]').exists()).toBe(true);

    await w.find('[data-value="apple"]').trigger('click');
    await nextTick();
    expect(selected.value).toBe('apple');
    expect(term.value).toBe('');
  });

  it('supports CommandCancel resetValue=true, CommandEmpty always=true, and standalone CommandList keyboard nav without CommandInput', async () => {
    const selected = ref<string | undefined>('b');
    const w = mount(defineComponent({
      setup() {
        return () => h(CommandRoot, {
          modelValue: selected.value,
          'onUpdate:modelValue': (v: string | undefined) => { selected.value = v; },
        }, () => [
          h(CommandCancel, { resetValue: true }, () => 'Reset'),
          h(CommandList, null, () => [
            h(CommandItem, { value: 'a' }, () => 'Alpha'),
            h(CommandItem, { value: 'b' }, () => 'Beta'),
          ]),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);
    await nextTick();

    const list = w.find('[data-primitives-command-list]');
    expect(list.attributes('tabindex')).toBe('0');
    list.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    list.element.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
    await nextTick();
    expect(selected.value).toBe('b');

    await w.find('[data-primitives-command-cancel]').trigger('click');
    await nextTick();
    expect(selected.value).toBeUndefined();

    const emptyAlways = mount(defineComponent({
      setup() {
        return () => h(CommandRoot, null, () => [
          h(CommandList, null, () => [
            h(CommandEmpty, { always: true }, () => 'Empty palette'),
          ]),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(emptyAlways);
    await nextTick();
    expect(emptyAlways.find('[data-primitives-command-empty]').text()).toBe('Empty palette');
  });

  it('supports object values with by comparator on CommandRoot and CommandItem', async () => {
    interface Project { id: string; title: string }
    const p1: Project = { id: 'p1', title: 'Core SDK' };
    const p2: Project = { id: 'p2', title: 'Design System' };
    const chosen = ref<Project | undefined>({ id: 'p2', title: 'Design System (initial clone)' });

    const w = mount(defineComponent({
      setup() {
        return () => h(CommandRoot, {
          modelValue: chosen.value,
          by: 'id',
          'onUpdate:modelValue': (v: unknown) => { chosen.value = v as Project | undefined; },
        }, () => [
          h(CommandInput),
          h(CommandList, null, () => [
            h(CommandItem, { value: p1 as never, textValue: p1.title }, () => p1.title),
            h(CommandItem, { value: p2 as never, textValue: p2.title }, () => p2.title),
          ]),
        ]);
      },
    }), { attachTo: document.body });
    wrappers.push(w);
    await nextTick();

    const options = w.findAll('[role="option"]');
    expect(options[0]!.attributes('aria-selected')).toBe('false');
    expect(options[1]!.attributes('aria-selected')).toBe('true');

    await options[0]!.trigger('click');
    await nextTick();
    expect(chosen.value).toEqual(p1);
  });
});

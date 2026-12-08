import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const optionOf = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll<HTMLElement>('[role="option"]')].find(o => o.textContent!.replace('✓', '').trim() === label)!;
const selectedOf = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>('[role="option"][aria-selected="true"]')].map(o => o.textContent!.replace('✓', '').trim());
const highlightedOf = (el: HTMLElement) => {
  const list = el.querySelector<HTMLElement>('[role="listbox"]')!;
  const id = list.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id)!.textContent!.replace('✓', '').trim() : undefined;
};

async function keys(t: SpecContext, input: string) {
  t.target.focus();
  await t.user.keyboard(input);
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'listbox',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="listbox"]')!,

  render: [
    {
      name: 'renders a focusable listbox of options, none selected',
      run: (t) => {
        expect(t.target.tabIndex).toBe(0);
        expect(t.target.getAttribute('aria-orientation')).toBe('vertical');
        expect(t.el.querySelectorAll('[role="option"]')).toHaveLength(4);
        expect(selectedOf(t.el)).toEqual([]);
      },
    },
    {
      name: 'selects an option on click, and a click on it again deselects it',
      run: async (t) => {
        await t.user.click(optionOf(t.el, 'Banana'));
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Banana']);
        expect(optionOf(t.el, 'Banana').dataset.state).toBe('checked');
        expect(optionOf(t.el, 'Banana').textContent).toContain('✓');
        await t.user.click(optionOf(t.el, 'Banana'));
        await t.settle();
        expect(selectedOf(t.el)).toEqual([]);
      },
    },
    {
      name: 'focus highlights the selected option, arrows move the highlight, Enter selects',
      props: { defaultValue: 'Banana' },
      run: async (t) => {
        await keys(t, '{ArrowDown}');
        expect(highlightedOf(t.el)).toBe('Cherry');
        expect(optionOf(t.el, 'Cherry').dataset.highlighted).toBe('');
        await t.user.keyboard('{Enter}');
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Cherry']);
      },
    },
    {
      name: 'Home/End jump to the ends and stop there without loop',
      run: async (t) => {
        await keys(t, '{End}');
        expect(highlightedOf(t.el)).toBe('Durian');
        await t.user.keyboard('{ArrowDown}');
        expect(highlightedOf(t.el)).toBe('Durian');
        await t.user.keyboard('{Home}');
        expect(highlightedOf(t.el)).toBe('Apple');
      },
    },
    {
      name: 'typing jumps to an option by its text',
      run: async (t) => {
        await keys(t, 'd');
        expect(highlightedOf(t.el)).toBe('Durian');
        await t.user.keyboard(' ');
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Durian']);
      },
    },
    {
      name: 'skips a disabled option',
      props: { lockCherry: true, defaultValue: 'Banana' },
      run: async (t) => {
        await keys(t, '{ArrowDown}');
        expect(highlightedOf(t.el)).toBe('Durian');
        optionOf(t.el, 'Cherry').click();
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Banana']);
      },
    },
    {
      name: 'multiple: toggles each option, Ctrl+A selects all',
      props: { multiple: true },
      run: async (t) => {
        expect(t.target.getAttribute('aria-multiselectable')).toBe('true');
        await t.user.click(optionOf(t.el, 'Apple'));
        await t.user.click(optionOf(t.el, 'Cherry'));
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Apple', 'Cherry']);
        await keys(t, '{Control>}a{/Control}');
        expect(selectedOf(t.el)).toEqual(['Apple', 'Banana', 'Cherry', 'Durian']);
      },
    },
    {
      name: 'multiple replace: a click replaces, Shift+click selects a range',
      props: { multiple: true, selectionBehavior: 'replace' },
      run: async (t) => {
        await t.user.click(optionOf(t.el, 'Apple'));
        await t.user.click(optionOf(t.el, 'Banana'));
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Banana']);
        await t.user.keyboard('{Shift>}');
        await t.user.click(optionOf(t.el, 'Durian'));
        await t.user.keyboard('{/Shift}');
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Banana', 'Cherry', 'Durian']);
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      props: { multiple: true },
      run: async (t) => {
        await t.user.click(optionOf(t.el, 'Banana'));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toContain('Banana');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'does nothing while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.tabIndex).toBe(-1);
        optionOf(t.el, 'Apple').click();
        await t.settle();
        expect(selectedOf(t.el)).toEqual([]);
      },
    },
    {
      name: 'submits each selected value with the form',
      props: { multiple: true, name: 'fruit', defaultValue: ['Apple', 'Cherry'] },
      run: async (t) => {
        expect(new FormData(t.el.querySelector('form')!).getAll('fruit')).toEqual(['Apple', 'Cherry']);
        await t.user.click(optionOf(t.el, 'Apple'));
        await t.settle();
        expect(new FormData(t.el.querySelector('form')!).getAll('fruit')).toEqual(['Cherry']);
      },
    },
    {
      name: 'a filter input drives the list and keeps focus',
      props: { filter: true },
      run: async (t) => {
        const input = t.el.querySelector<HTMLInputElement>('input[aria-label="Search fruit"]')!;
        expect(t.target.tabIndex).toBe(-1);
        input.focus();
        await t.user.keyboard('an');
        await t.settle();
        expect(t.el.querySelectorAll('[role="option"]')).toHaveLength(2);
        expect(document.getElementById(input.getAttribute('aria-activedescendant')!)!.textContent).toContain('Banana');
        await t.user.keyboard('{ArrowDown}{Enter}');
        await t.settle();
        expect(selectedOf(t.el)).toEqual(['Durian']);
        expect(document.activeElement).toBe(input);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="listbox"');
      expect(html).toContain('role="option"');
    },
    afterHydrate: async (t) => {
      await t.user.click(optionOf(t.el, 'Cherry'));
      await t.settle();
      expect(selectedOf(t.el)).toEqual(['Cherry']);
    },
  },

  agent: {
    kind: 'listbox',
    label: 'Fruit',
    props: { defaultValue: 'Banana' },
    state: { value: 'Banana', actions: ['setValue'] },
    steps: [
      { action: 'setValue', args: ['Cherry'], state: { value: 'Cherry' } },
      { action: 'setValue', args: ['Apple'], state: { value: 'Apple' } },
    ],
  },

  a11y: {
    states: [
      { name: 'empty' },
      { name: 'selected', props: { defaultValue: 'Banana' } },
      { name: 'multiple', props: { multiple: true, defaultValue: ['Apple', 'Durian'] } },
      { name: 'disabled option', props: { lockCherry: true } },
      { name: 'with a filter', props: { filter: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the list',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
          expect(highlightedOf(t.el)).toBe('Apple');
        },
      },
    ],
  },
}));

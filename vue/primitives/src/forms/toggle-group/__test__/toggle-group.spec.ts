import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const itemOf = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;
const items = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('button[aria-label]')];
const checkedOf = (el: HTMLElement) => el.getAttribute('aria-checked');
const pressedOf = (el: HTMLElement) => el.getAttribute('aria-pressed');
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const groupOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[aria-label="Formatting"]')!;
const resetOf = (el: HTMLElement) => el.querySelector<HTMLElement>('button[type="reset"]')!;

runComponentSpec(defineComponentSpec({
  name: 'toggle group',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => itemOf(el, 'bold'),

  render: [
    {
      name: 'is a radio group of radios when single',
      run: (t) => {
        expect(groupOf(t.el).getAttribute('role')).toBe('radiogroup');
        expect(groupOf(t.el).getAttribute('aria-orientation')).toBe('horizontal');
        expect(items(t.el).map(item => item.getAttribute('role'))).toEqual(['radio', 'radio', 'radio']);
        expect(checkedOf(t.target)).toBe('true');
        expect(pressedOf(t.target)).toBeNull();
        expect(t.target.dataset.state).toBe('on');
        expect(itemOf(t.el, 'italic').dataset.state).toBe('off');
      },
    },
    {
      name: 'single: pressing another replaces, pressing the one that is on turns it off',
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'italic'));
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
        expect(checkedOf(itemOf(t.el, 'italic'))).toBe('true');
        await t.user.click(itemOf(t.el, 'italic'));
        await t.settle();
        expect(items(t.el).map(checkedOf)).toEqual(['false', 'false', 'false']);
      },
    },
    {
      name: 'is a group of toggle buttons when multiple',
      props: { multiple: true },
      run: async (t) => {
        expect(groupOf(t.el).getAttribute('role')).toBe('group');
        expect(groupOf(t.el).hasAttribute('aria-orientation')).toBe(false);
        expect(t.target.getAttribute('role')).toBeNull();
        expect(pressedOf(t.target)).toBe('true');
        await t.user.click(itemOf(t.el, 'underline'));
        await t.settle();
        expect(items(t.el).map(pressedOf)).toEqual(['true', 'false', 'true']);
        await t.user.click(t.target);
        await t.settle();
        expect(items(t.el).map(pressedOf)).toEqual(['false', 'false', 'true']);
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      props: { multiple: true },
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'italic'));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('bold,italic');
      },
    },
    {
      name: 'disables every item',
      props: { disabled: true },
      run: async (t) => {
        expect(groupOf(t.el).getAttribute('aria-disabled')).toBe('true');
        expect((itemOf(t.el, 'italic') as HTMLButtonElement).disabled).toBe(true);
        itemOf(t.el, 'italic').click();
        await t.settle();
        expect(checkedOf(itemOf(t.el, 'italic'))).toBe('false');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(groupOf(t.el).classList.contains('mine')).toBe(true),
    },
    {
      name: 'is one tab stop on the item that is on, with arrows between the enabled items',
      props: { lockItalic: true, defaultValue: 'underline' },
      run: async (t) => {
        expect(items(t.el).map(item => item.tabIndex)).toEqual([-1, -1, 0]);
        itemOf(t.el, 'underline').focus();
        await t.user.keyboard('{ArrowRight}');
        expect(document.activeElement, 'wraps to the start').toBe(t.target);
        await t.user.keyboard('{ArrowRight}');
        expect(document.activeElement, 'skips the disabled italic').toBe(itemOf(t.el, 'underline'));
        await t.user.keyboard('{Home}{Space}');
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
      },
    },
    {
      name: 'without an item on, the first enabled item is the tab stop',
      props: { defaultValue: [], multiple: true },
      run: t => expect(items(t.el).map(item => item.tabIndex)).toEqual([0, -1, -1]),
    },
    {
      name: 'without roving focus, every item is in the tab order and arrows do nothing',
      props: { roving: false },
      run: async (t) => {
        expect(items(t.el).every(item => !item.hasAttribute('tabindex'))).toBe(true);
        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'submits each value that is on under the group name',
      props: { name: 'marks', multiple: true, defaultValue: ['underline', 'bold'] },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).getAll('marks')).toEqual(['bold', 'underline']);
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('marks')).toEqual(['underline']);
      },
    },
    {
      name: 'requires one item that is on',
      props: { name: 'marks', required: true, defaultValue: [], multiple: true },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(itemOf(t.el, 'italic'));
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'marks' },
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'underline'));
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('marks')).toEqual(['underline']);
        await t.user.click(resetOf(t.el));
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(new FormData(formOf(t.el)).getAll('marks')).toEqual(['bold']);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="radiogroup"');
      expect(html).toContain('aria-checked="true"');
    },
    afterHydrate: async (t) => {
      await t.user.click(itemOf(t.el, 'italic'));
      await t.settle();
      expect(checkedOf(itemOf(t.el, 'italic'))).toBe('true');
    },
  },

  agent: {
    kind: 'toggle-group',
    label: 'Formatting',
    state: { value: 'bold', actions: ['setValue', 'press'] },
    steps: [
      { action: 'setValue', args: ['italic'], state: { value: 'italic' } },
      { action: 'setValue', args: ['underline'], state: { value: 'underline' } },
    ],
  },

  a11y: {
    states: [
      { name: 'single' },
      { name: 'none on', props: { defaultValue: [], multiple: true } },
      { name: 'multiple', props: { multiple: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'marks', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the item that is on, and leaves the group on the next Tab',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
          await t.user.tab();
          expect(document.activeElement).toBe(resetOf(t.el));
        },
      },
      {
        name: 'arrows move focus without changing the selection, Space presses',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(itemOf(t.el, 'italic'));
          expect(checkedOf(t.target)).toBe('true');
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(checkedOf(itemOf(t.el, 'italic'))).toBe('true');
        },
      },
    ],
  },
}));

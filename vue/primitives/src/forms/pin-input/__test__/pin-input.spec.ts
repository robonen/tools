import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const cellsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLInputElement>('input[data-index]')];
const cellOf = (el: HTMLElement, i: number) => cellsOf(el)[i]!;
const codeOf = (el: HTMLElement) => el.querySelector('[data-code]')!.textContent;
const doneOf = (el: HTMLElement) => el.querySelector('[data-done]')!.textContent;
const formOf = (el: HTMLElement) => el.querySelector('form')!;
function paste(target: Element | null, text: string): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text', text);
  target!.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
}
const groupOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="group"]')!;

runComponentSpec(defineComponentSpec({
  name: 'pin input',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: groupOf,

  render: [
    {
      name: 'renders a group of named cells',
      run: (t) => {
        const cells = cellsOf(t.el);
        expect(cells).toHaveLength(4);
        expect(cells[0]!.getAttribute('aria-label')).toBe('Character 1 of 4');
        expect(cells[3]!.getAttribute('aria-label')).toBe('Character 4 of 4');
        expect(cells[0]!.getAttribute('placeholder')).toBe('○');
        expect(cells[0]!.getAttribute('autocomplete')).toBe('off');
        expect(t.target.hasAttribute('data-complete')).toBe(false);
      },
    },
    {
      name: 'typing fills a cell and moves on; the last one completes the code',
      run: async (t) => {
        cellOf(t.el, 0).focus();
        await t.user.keyboard('ab');
        await t.settle();
        expect(document.activeElement).toBe(cellOf(t.el, 2));
        expect(codeOf(t.el)).toBe('ab');
        await t.user.keyboard('cd');
        await t.settle();
        expect(codeOf(t.el)).toBe('abcd');
        expect(doneOf(t.el)).toBe('abcd');
        expect(t.target.hasAttribute('data-complete')).toBe(true);
        expect(cellOf(t.el, 3).hasAttribute('data-complete')).toBe(true);
      },
    },
    {
      name: 'typing over a filled cell replaces its character',
      props: { defaultValue: ['a', 'b', 'c', 'd'] },
      run: async (t) => {
        await t.user.click(cellOf(t.el, 1));
        await t.user.keyboard('x');
        await t.settle();
        expect(codeOf(t.el)).toBe('axcd');
        expect(cellOf(t.el, 1).value).toBe('x');
        expect(doneOf(t.el)).toBe('axcd');
      },
    },
    {
      name: 'Backspace clears the cell, then the previous one',
      props: { defaultValue: ['1', '2'] },
      run: async (t) => {
        cellOf(t.el, 1).focus();
        await t.user.keyboard('{Backspace}');
        await t.settle();
        expect(codeOf(t.el)).toBe('1');
        expect(document.activeElement).toBe(cellOf(t.el, 1));
        await t.user.keyboard('{Backspace}');
        await t.settle();
        expect(codeOf(t.el)).toBe('');
        expect(document.activeElement).toBe(cellOf(t.el, 0));
      },
    },
    {
      name: 'a paste spreads across the cells from the focused one',
      run: async (t) => {
        cellOf(t.el, 1).focus();
        paste(cellOf(t.el, 1), 'xyz!');
        await t.settle();
        expect(codeOf(t.el)).toBe('xyz');
        expect(cellOf(t.el, 0).value).toBe('');
        expect(cellOf(t.el, 3).value).toBe('z');
        expect(document.activeElement).toBe(cellOf(t.el, 3));
      },
    },
    {
      name: 'numbers: only digits go in',
      props: { type: 'number' },
      run: async (t) => {
        expect(cellOf(t.el, 0).getAttribute('inputmode')).toBe('numeric');
        expect(cellOf(t.el, 0).getAttribute('aria-label')).toBe('Digit 1 of 4');
        cellOf(t.el, 0).focus();
        await t.user.keyboard('a1');
        await t.settle();
        expect(codeOf(t.el)).toBe('1');
        expect(cellOf(t.el, 0).value).toBe('1');
        paste(document.activeElement, '2-3 4');
        await t.settle();
        expect(codeOf(t.el)).toBe('1234');
      },
    },
    {
      name: 'mask hides the characters',
      props: { mask: true, defaultValue: ['1'] },
      run: t => expect(cellsOf(t.el).every(cell => cell.type === 'password')).toBe(true),
    },
    {
      name: 'otp: autofill hint, and focus goes to the first empty cell',
      props: { otp: true, defaultValue: ['1'] },
      run: async (t) => {
        expect(cellOf(t.el, 0).getAttribute('autocomplete')).toBe('one-time-code');
        await t.user.click(cellOf(t.el, 3));
        expect(document.activeElement).toBe(cellOf(t.el, 1));
      },
    },
    {
      name: 'an autofilled code in one cell spreads across',
      run: async (t) => {
        const cell = cellOf(t.el, 0);
        cell.focus();
        cell.value = '9876';
        cell.dispatchEvent(new Event('input', { bubbles: true }));
        await t.settle();
        expect(codeOf(t.el)).toBe('9876');
        expect(cell.value).toBe('9');
      },
    },
    {
      name: 'the focused empty cell hides its placeholder',
      run: async (t) => {
        cellOf(t.el, 0).focus();
        await t.settle();
        expect(cellOf(t.el, 0).hasAttribute('placeholder')).toBe(false);
        expect(cellOf(t.el, 1).getAttribute('placeholder')).toBe('○');
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: (t) => {
        expect(cellsOf(t.el).every(cell => cell.disabled)).toBe(true);
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('role')).toBe('group'),
    },
    {
      name: 'submits the joined code under its name and restores it on reset',
      props: { name: 'code', defaultValue: ['1', '2'] },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('code')).toBe('12');
        cellOf(t.el, 2).focus();
        await t.user.keyboard('3');
        await t.settle();
        expect(new FormData(formOf(t.el)).get('code')).toBe('123');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('code')).toBe('12');
        expect(cellOf(t.el, 2).value).toBe('');
      },
    },
    {
      name: 'is required for the form until every cell is filled',
      props: { required: true, defaultValue: ['1', '2', '3'] },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        cellOf(t.el, 3).focus();
        await t.user.keyboard('4');
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="group"');
      expect(html).toContain('aria-label="Character 1 of 4"');
    },
    afterHydrate: async (t) => {
      cellOf(t.el, 0).focus();
      await t.user.keyboard('a');
      await t.settle();
      expect(codeOf(t.el)).toBe('a');
      expect(document.activeElement).toBe(cellOf(t.el, 1));
    },
  },

  agent: {
    kind: 'pin-input',
    label: 'Code',
    state: { value: '', complete: false, actions: ['setValue'] },
    steps: [
      { action: 'setValue', args: ['12'], state: { value: '12', complete: false } },
      { action: 'setValue', args: ['9876'], state: { value: '9876', complete: true } },
    ],
  },

  a11y: {
    states: [
      { name: 'empty' },
      { name: 'filled', props: { defaultValue: ['1', '2', '3', '4'] } },
      { name: 'masked', props: { mask: true, defaultValue: ['1'] } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'code', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab walks the cells',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(cellOf(t.el, 0));
          await t.user.tab();
          expect(document.activeElement).toBe(cellOf(t.el, 1));
        },
      },
      {
        name: 'arrows, Home and End move between cells, skipping a disabled one',
        props: { cellDisabled: 1 },
        run: async (t) => {
          cellOf(t.el, 0).focus();
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(cellOf(t.el, 2));
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(cellOf(t.el, 0));
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(cellOf(t.el, 0));
          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(cellOf(t.el, 3));
          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(cellOf(t.el, 0));
        },
      },
      {
        name: 'right to left: the arrows follow the reading direction',
        props: { dir: 'rtl' },
        run: async (t) => {
          expect(t.target.getAttribute('dir')).toBe('rtl');
          cellOf(t.el, 0).focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(cellOf(t.el, 1));
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(cellOf(t.el, 0));
        },
      },
      {
        name: 'Delete clears the focused cell',
        props: { defaultValue: ['1', '2'] },
        run: async (t) => {
          cellOf(t.el, 0).focus();
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(codeOf(t.el)).toBe('2');
          expect(cellOf(t.el, 0).value).toBe('');
        },
      },
    ],
  },
}));

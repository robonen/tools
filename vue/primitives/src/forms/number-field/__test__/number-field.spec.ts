import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('[role="spinbutton"]')!;
const plusOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="Increase"]')!;
const minusOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="Decrease"]')!;
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const nowOf = (el: HTMLElement) => inputOf(el).getAttribute('aria-valuenow');

runComponentSpec(defineComponentSpec({
  name: 'number field',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: inputOf,

  render: [
    {
      name: 'renders a spinbutton with its value and bounds',
      run: (t) => {
        const input = t.target as HTMLInputElement;
        expect(input.value).toBe('2');
        expect(input.getAttribute('aria-valuenow')).toBe('2');
        expect(input.getAttribute('aria-valuemin')).toBe('0');
        expect(input.getAttribute('aria-valuemax')).toBe('10');
        expect(input.getAttribute('inputmode')).toBe('numeric');
        expect(plusOf(t.el).getAttribute('tabindex')).toBe('-1');
        expect(plusOf(t.el).getAttribute('aria-controls')).toBe(input.id);
      },
    },
    {
      name: 'the stepper buttons step and keep focus on the input',
      run: async (t) => {
        t.target.focus();
        await t.user.click(plusOf(t.el));
        await t.settle();
        expect(nowOf(t.el)).toBe('3');
        expect(document.activeElement).toBe(t.target);
        await t.user.click(minusOf(t.el));
        await t.user.click(minusOf(t.el));
        await t.settle();
        expect(nowOf(t.el)).toBe('1');
      },
    },
    {
      name: 'the buttons are disabled at the bounds',
      props: { defaultValue: 10 },
      run: async (t) => {
        expect(plusOf(t.el).disabled).toBe(true);
        expect(minusOf(t.el).disabled).toBe(false);
      },
    },
    {
      name: 'typing changes the value as it goes, and commits clamped and snapped',
      props: { step: 5, max: 100 },
      run: async (t) => {
        const input = t.target as HTMLInputElement;
        await t.user.clear(input);
        await t.user.type(input, '23');
        await t.settle();
        expect(nowOf(t.el), 'not snapped while typing').toBe('23');
        await t.user.keyboard('{Enter}');
        await t.settle();
        expect(input.value).toBe('25');
        await t.user.clear(input);
        await t.user.type(input, '500');
        input.blur();
        await t.settle();
        expect(input.value).toBe('100');
      },
    },
    {
      name: 'an empty field is null',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.clear(t.target);
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('');
        expect(t.target.hasAttribute('aria-valuenow')).toBe(false);
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(plusOf(t.el));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('3');
      },
    },
    {
      name: 'formats with formatOptions and rejects characters that make no number',
      props: { currency: true, defaultValue: 1234.5, max: 10000 },
      run: async (t) => {
        const input = t.target as HTMLInputElement;
        expect(input.value).toBe('$1,234.50');
        expect(input.getAttribute('aria-valuetext')).toBe('$1,234.50');
        expect(input.getAttribute('inputmode')).toBe('decimal');
        await t.user.clear(input);
        await t.user.type(input, '12x');
        await t.settle();
        expect(input.value).toBe('12');
        await t.user.keyboard('{Enter}');
        await t.settle();
        expect(input.value).toBe('$12.00');
      },
    },
    {
      name: 'stays put while disabled or readonly',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLInputElement).disabled).toBe(true);
        expect(plusOf(t.el).disabled).toBe(true);
        expect(t.el.querySelector('[role="group"]')!.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'readonly: keys do nothing',
      props: { readonly: true },
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{ArrowUp}');
        await t.settle();
        expect(nowOf(t.el)).toBe('2');
        expect(plusOf(t.el).disabled).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('role')).toBe('group'),
    },
    {
      name: 'submits the plain number under its name and restores it on reset',
      props: { name: 'quantity', currency: true },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('quantity')).toBe('2');
        await t.user.click(plusOf(t.el));
        await t.settle();
        expect(new FormData(formOf(t.el)).get('quantity')).toBe('3');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect((t.target as HTMLInputElement).value).toBe('$2.00');
        expect(new FormData(formOf(t.el)).get('quantity')).toBe('2');
      },
    },
    {
      name: 'is required for the form',
      props: { required: true, defaultValue: null },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(plusOf(t.el));
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="spinbutton"');
      expect(html).toContain('aria-valuenow="2"');
      expect(html).toContain('value="2"');
    },
    afterHydrate: async (t) => {
      await t.user.click(plusOf(t.el));
      await t.settle();
      expect(nowOf(t.el)).toBe('3');
    },
  },

  agent: {
    kind: 'number-field',
    label: 'Quantity',
    state: { value: 2, actions: ['setValue'] },
    steps: [
      { action: 'setValue', args: [7], state: { value: 7 } },
      { action: 'setValue', args: [0], state: { value: 0 } },
    ],
  },

  a11y: {
    states: [
      { name: 'with a value' },
      { name: 'empty', props: { defaultValue: null } },
      { name: 'formatted', props: { currency: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'quantity', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the input only',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
          await t.user.tab();
          expect(document.activeElement).toBe(t.el.querySelector('button[type="reset"]'));
        },
      },
      {
        name: 'arrows step, Shift and PageUp/PageDown take large steps, Home/End go to the bounds',
        props: { max: 100 },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');
          await t.settle();
          expect(nowOf(t.el)).toBe('3');
          await t.user.keyboard('{PageUp}');
          await t.settle();
          expect(nowOf(t.el)).toBe('13');
          await t.user.keyboard('{Shift>}{ArrowDown}{/Shift}');
          await t.settle();
          expect(nowOf(t.el)).toBe('3');
          await t.user.keyboard('{End}');
          await t.settle();
          expect(nowOf(t.el)).toBe('100');
          await t.user.keyboard('{Home}');
          await t.settle();
          expect(nowOf(t.el)).toBe('0');
        },
      },
    ],
  },
}));

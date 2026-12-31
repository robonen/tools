import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('input[aria-label="Phone number"]')!;
const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-masked-input]')!;
const clearOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('button[aria-label="Clear phone number"]')!;
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;
const formOf = (el: HTMLElement) => el.querySelector('form')!;

runComponentSpec(defineComponentSpec({
  name: 'masked-input',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: inputOf,

  render: [
    {
      name: 'renders conformed initial value and updates state to complete when finishing digits',
      run: async (t) => {
        const input = inputOf(t.el);
        expect(input.value).toBe('(555) 123-4');
        expect(rootOf(t.el).getAttribute('data-state')).toBe('incomplete');

        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        await t.user.keyboard('567');
        await t.settle();
        expect(input.value).toBe('(555) 123-4567');
        expect(rootOf(t.el).getAttribute('data-state')).toBe('complete');
        expect(outputOf(t.el)).toBe('(555) 123-4567');
      },
    },
    {
      name: 'supports unmasked valueMode and submits raw value in FormData',
      props: { valueMode: 'unmasked', name: 'phone' },
      run: async (t) => {
        const input = inputOf(t.el);
        expect(input.value).toBe('(555) 123-4');
        expect(new FormData(formOf(t.el)).get('phone')).toBe('5551234');

        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        await t.user.keyboard('567');
        await t.settle();
        expect(outputOf(t.el)).toBe('5551234567');
        expect(new FormData(formOf(t.el)).get('phone')).toBe('5551234567');
      },
    },
    {
      name: 'clear button empties the input and refocuses it',
      run: async (t) => {
        await t.user.click(clearOf(t.el));
        await t.settle();
        expect(inputOf(t.el).value).toBe('');
        expect(rootOf(t.el).getAttribute('data-state')).toBe('empty');
        expect(document.activeElement).toBe(inputOf(t.el));
      },
    },
    {
      name: 'blocks editing when disabled',
      props: { disabled: true },
      run: (t) => {
        expect(inputOf(t.el).disabled).toBe(true);
        expect(clearOf(t.el).disabled).toBe(true);
        expect(rootOf(t.el).hasAttribute('data-disabled')).toBe(true);
      },
    },
  ],

  ssr: {
    afterHydrate: async (t) => {
      const input = inputOf(t.el);
      expect(input.value).toBe('(555) 123-4');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
      await t.user.keyboard('567');
      await t.settle();
      expect(input.value).toBe('(555) 123-4567');
    },
  },

  agent: {
    kind: 'masked-input',
    label: 'Phone number',
    state: { value: '5551234', masked: '(555) 123-4', unmasked: '5551234', complete: false },
    steps: [
      {
        action: 'setValue',
        args: ['(212) 555-0199'],
        state: { value: '(212) 555-0199', masked: '(212) 555-0199', unmasked: '2125550199', complete: true },
      },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [{
      name: 'typing filters non-digits, Escape clears when clearOnEscape is enabled',
      run: async (t) => {
        const input = inputOf(t.el);
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
        await t.user.keyboard('abc567');
        await t.settle();
        expect(input.value).toBe('(555) 123-4567');

        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(input.value).toBe('');
        expect(rootOf(t.el).getAttribute('data-state')).toBe('empty');
      },
    }],
  },
}));

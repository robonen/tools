import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('#name-input')!;
const previewOf = (el: HTMLElement) => inputOf(el).previousElementSibling as HTMLElement;
const buttonOf = (el: HTMLElement, text: string) => [...el.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent!.trim() === text)!;
const valueOf = (el: HTMLElement) => el.querySelector('[data-value]')!.textContent;
const submittedOf = (el: HTMLElement) => el.querySelector('[data-submitted]')!.textContent;
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const shown = (node: HTMLElement) => !node.hidden && getComputedStyle(node).display !== 'none';

runComponentSpec(defineComponentSpec({
  name: 'editable',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[dir]')!,

  render: [
    {
      name: 'shows the value as text until edited',
      run: (t) => {
        expect(t.target.getAttribute('data-state')).toBe('preview');
        expect(previewOf(t.el).textContent).toBe('Ada');
        expect(shown(previewOf(t.el))).toBe(true);
        expect(shown(inputOf(t.el))).toBe(false);
        expect(shown(buttonOf(t.el, 'Edit'))).toBe(true);
        expect(shown(buttonOf(t.el, 'Save'))).toBe(false);
      },
    },
    {
      name: 'focusing the preview edits; leaving saves',
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        expect(t.target.getAttribute('data-state')).toBe('edit');
        expect(document.activeElement).toBe(inputOf(t.el));
        await t.user.clear(inputOf(t.el));
        await t.user.type(inputOf(t.el), 'Grace');
        expect(valueOf(t.el), 'not saved while typing').toBe('Ada');
        await t.user.click(t.el.querySelector<HTMLElement>('[data-outside]')!);
        await t.settle();
        expect(valueOf(t.el)).toBe('Grace');
        expect(submittedOf(t.el)).toBe('Grace');
        expect(t.target.getAttribute('data-state')).toBe('preview');
        expect(previewOf(t.el).textContent).toBe('Grace');
      },
    },
    {
      name: 'focus leaving the field saves',
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), '!');
        // Forward Tab reaches Save inside the field; backwards leaves it.
        await t.user.tab({ shift: true });
        await t.settle();
        expect(valueOf(t.el)).toBe('Ada!');
      },
    },
    {
      name: 'Escape drops the draft',
      props: { submitMode: 'both' },
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), 'xyz');
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(valueOf(t.el)).toBe('Ada');
        expect(t.target.getAttribute('data-state')).toBe('preview');
        expect(previewOf(t.el).textContent).toBe('Ada');
      },
    },
    {
      name: 'submitMode enter: Enter saves, leaving drops',
      props: { submitMode: 'enter' },
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), '1{Enter}');
        await t.settle();
        expect(valueOf(t.el)).toBe('Ada1');
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), '2');
        await t.user.click(t.el.querySelector<HTMLElement>('[data-outside]')!);
        await t.settle();
        expect(valueOf(t.el)).toBe('Ada1');
      },
    },
    {
      name: 'the triggers edit, save and cancel',
      props: { activationMode: 'none', submitMode: 'none' },
      run: async (t) => {
        expect(previewOf(t.el).hasAttribute('tabindex')).toBe(false);
        await t.user.click(buttonOf(t.el, 'Edit'));
        await t.settle();
        expect(document.activeElement).toBe(inputOf(t.el));
        expect(shown(buttonOf(t.el, 'Edit'))).toBe(false);
        await t.user.type(inputOf(t.el), 'X');
        await t.user.click(buttonOf(t.el, 'Cancel'));
        await t.settle();
        expect(valueOf(t.el)).toBe('Ada');
        await t.user.click(buttonOf(t.el, 'Edit'));
        await t.user.type(inputOf(t.el), 'Y');
        await t.user.click(buttonOf(t.el, 'Save'));
        await t.settle();
        expect(valueOf(t.el)).toBe('AdaY');
        expect(submittedOf(t.el)).toBe('AdaY');
      },
    },
    {
      name: 'double-click activation',
      props: { activationMode: 'dblclick' },
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        expect(t.target.getAttribute('data-state')).toBe('preview');
        await t.user.dblClick(previewOf(t.el));
        await t.settle();
        expect(t.target.getAttribute('data-state')).toBe('edit');
      },
    },
    {
      name: 'selects the text with selectOnFocus',
      props: { selectOnFocus: true },
      run: async (t) => {
        previewOf(t.el).focus();
        await t.settle();
        const input = inputOf(t.el);
        expect([input.selectionStart, input.selectionEnd]).toEqual([0, 3]);
      },
    },
    {
      name: 'an empty value shows the placeholder',
      props: { defaultValue: '' },
      run: (t) => {
        expect(previewOf(t.el).textContent).toBe('Your name');
        expect(previewOf(t.el).hasAttribute('data-placeholder-shown')).toBe(true);
        expect(t.target.hasAttribute('data-empty')).toBe(true);
        expect(inputOf(t.el).placeholder).toBe('Your name');
      },
    },
    {
      name: 'autoResize keeps both in one grid cell',
      props: { autoResize: true },
      run: (t) => {
        expect(getComputedStyle(inputOf(t.el).parentElement!).display).toBe('inline-grid');
        expect(getComputedStyle(inputOf(t.el)).visibility).toBe('hidden');
        expect(getComputedStyle(previewOf(t.el)).visibility).toBe('visible');
      },
    },
    {
      name: 'starts in editing with defaultEditing',
      props: { defaultEditing: true },
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('data-state')).toBe('edit');
        expect(shown(inputOf(t.el))).toBe(true);
      },
    },
    {
      name: 'disabled or readonly: no editing',
      props: { readonly: true },
      run: async (t) => {
        previewOf(t.el).focus();
        await t.user.click(buttonOf(t.el, 'Edit'));
        await t.settle();
        expect(t.target.getAttribute('data-state')).toBe('preview');
        expect(t.target.hasAttribute('data-readonly')).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('data-state')).toBe('preview'),
    },
    {
      name: 'submits the saved value under its name and restores it on reset',
      props: { name: 'person' },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('person')).toBe('Ada');
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), 'm');
        await t.user.tab({ shift: true });
        await t.settle();
        expect(new FormData(formOf(t.el)).get('person')).toBe('Adam');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('person')).toBe('Ada');
        expect(previewOf(t.el).textContent).toBe('Ada');
      },
    },
    {
      name: 'is required for the form while empty',
      props: { name: 'person', required: true, defaultValue: '' },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        previewOf(t.el).focus();
        await t.settle();
        await t.user.type(inputOf(t.el), 'Ada');
        await t.user.tab({ shift: true });
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-state="preview"');
      expect(html).toContain('Ada');
    },
    afterHydrate: async (t) => {
      previewOf(t.el).focus();
      await t.settle();
      expect(t.target.getAttribute('data-state')).toBe('edit');
    },
  },

  agent: {
    kind: 'editable',
    label: 'Name',
    state: { value: 'Ada', editing: false, actions: ['setValue'] },
    steps: [
      { action: 'setValue', args: ['Grace'], state: { value: 'Grace', editing: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'preview' },
      { name: 'editing', props: { defaultEditing: true } },
      { name: 'empty', props: { defaultValue: '' } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'person', required: true } },
    ],
    keyboard: [
      {
        name: 'Enter or F2 on the preview edits (double-click activation)',
        props: { activationMode: 'dblclick' },
        run: async (t) => {
          previewOf(t.el).focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(inputOf(t.el));
          await t.user.keyboard('{Escape}');
          await t.settle();
          previewOf(t.el).focus();
          await t.user.keyboard('{F2}');
          await t.settle();
          expect(t.target.getAttribute('data-state')).toBe('edit');
        },
      },
    ],
  },
}));

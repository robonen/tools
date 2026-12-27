import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('#people')!;
const tagsOf = (el: HTMLElement) => el.querySelector('[data-tags]')!.textContent;
const invalidOf = (el: HTMLElement) => el.querySelector('[data-refused]')!.textContent;
const itemsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-state][aria-labelledby]')];
const activeOf = (el: HTMLElement) => itemsOf(el).findIndex(item => item.getAttribute('data-state') === 'active');
const buttonOf = (el: HTMLElement, name: string) => el.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`) ?? [...el.querySelectorAll('button')].find(b => b.textContent!.trim() === name)!;
const formOf = (el: HTMLElement) => el.querySelector('form')!;

function paste(target: Element, text: string): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text', text);
  target.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
}

runComponentSpec(defineComponentSpec({
  name: 'tags input',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[dir]')!,

  render: [
    {
      name: 'renders the tags, each named by its text',
      run: (t) => {
        const items = itemsOf(t.el);
        expect(items).toHaveLength(2);
        const textId = items[0]!.getAttribute('aria-labelledby')!;
        expect(t.el.querySelector(`[id="${textId}"]`)!.textContent).toBe('ada');
        expect(buttonOf(t.el, 'Remove grace')).toBeTruthy();
        expect(buttonOf(t.el, 'Remove grace').tabIndex).toBe(-1);
      },
    },
    {
      name: 'Enter and the delimiter add the typed text',
      run: async (t) => {
        await t.user.type(inputOf(t.el), ' alan {Enter}');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|alan');
        expect(inputOf(t.el).value).toBe('');
        await t.user.type(inputOf(t.el), 'linus,');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|alan|linus');
        expect(inputOf(t.el).value).toBe('');
      },
    },
    {
      name: 'refuses a duplicate and keeps the text',
      run: async (t) => {
        await t.user.type(inputOf(t.el), 'ada{Enter}');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace');
        expect(invalidOf(t.el)).toBe('ada:duplicate');
        expect(inputOf(t.el).value).toBe('ada');
        expect(t.target.hasAttribute('data-invalid')).toBe(true);
        expect(inputOf(t.el).getAttribute('aria-invalid')).toBe('true');
        await t.user.type(inputOf(t.el), 'm');
        expect(t.target.hasAttribute('data-invalid')).toBe(false);
      },
    },
    {
      name: 'duplicate: true allows it',
      props: { duplicate: true },
      run: async (t) => {
        await t.user.type(inputOf(t.el), 'ada{Enter}');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|ada');
      },
    },
    {
      name: 'refuses past max',
      props: { max: 2 },
      run: async (t) => {
        await t.user.type(inputOf(t.el), 'alan{Enter}');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace');
        expect(invalidOf(t.el)).toBe('alan:max');
      },
    },
    {
      name: 'the delete button and Clear remove tags',
      run: async (t) => {
        await t.user.click(buttonOf(t.el, 'Remove ada'));
        await t.settle();
        expect(tagsOf(t.el)).toBe('grace');
        await t.user.click(buttonOf(t.el, 'Clear'));
        await t.settle();
        expect(tagsOf(t.el)).toBe('');
        expect(document.activeElement).toBe(inputOf(t.el));
      },
    },
    {
      name: 'a paste becomes tags with addOnPaste',
      props: { addOnPaste: true },
      run: async (t) => {
        inputOf(t.el).focus();
        paste(inputOf(t.el), 'alan, linus,, ada');
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|alan|linus');
      },
    },
    {
      name: 'Tab adds with addOnTab and stays in the field',
      props: { addOnTab: true },
      run: async (t) => {
        await t.user.type(inputOf(t.el), 'alan');
        await t.user.tab();
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|alan');
        expect(document.activeElement).toBe(inputOf(t.el));
      },
    },
    {
      name: 'leaving the field adds with addOnBlur',
      props: { addOnBlur: true },
      run: async (t) => {
        await t.user.type(inputOf(t.el), 'alan');
        await t.user.click(t.el.querySelector<HTMLElement>('[data-outside]')!);
        await t.settle();
        expect(tagsOf(t.el)).toBe('ada|grace|alan');
      },
    },
    {
      name: 'marks focus inside',
      run: async (t) => {
        expect(t.target.hasAttribute('data-focused')).toBe(false);
        inputOf(t.el).focus();
        await t.settle();
        expect(t.target.hasAttribute('data-focused')).toBe(true);
        inputOf(t.el).blur();
        await t.settle();
        expect(t.target.hasAttribute('data-focused')).toBe(false);
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: (t) => {
        expect(inputOf(t.el).disabled).toBe(true);
        expect(buttonOf(t.el, 'Remove ada').disabled).toBe(true);
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('dir')).toBe('ltr'),
    },
    {
      name: 'submits an entry per tag and restores them on reset',
      props: { name: 'people' },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).getAll('people')).toEqual(['ada', 'grace']);
        await t.user.type(inputOf(t.el), 'alan{Enter}');
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('people')).toEqual(['ada', 'grace', 'alan']);
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('people')).toEqual(['ada', 'grace']);
        expect(itemsOf(t.el)).toHaveLength(2);
      },
    },
    {
      name: 'is required for the form until a tag is added',
      props: { name: 'people', required: true, defaultValue: [] },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.type(inputOf(t.el), 'ada{Enter}');
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('ada');
      expect(html).toContain('id="people"');
    },
    afterHydrate: async (t) => {
      await t.user.type(inputOf(t.el), 'alan{Enter}');
      await t.settle();
      expect(itemsOf(t.el)).toHaveLength(3);
    },
  },

  agent: {
    kind: 'tags-input',
    label: 'People',
    state: { value: ['ada', 'grace'], actions: ['add', 'remove', 'clear'] },
    steps: [
      { action: 'add', args: ['alan'], state: { value: ['ada', 'grace', 'alan'] } },
      { action: 'remove', args: ['ada'], state: { value: ['grace', 'alan'] } },
    ],
  },

  a11y: {
    states: [
      { name: 'with tags' },
      { name: 'empty', props: { defaultValue: [] } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'people', required: true } },
    ],
    keyboard: [
      {
        name: 'Backspace selects the last tag, then removes it; the arrows move the selection',
        run: async (t) => {
          inputOf(t.el).focus();
          await t.user.keyboard('{Backspace}');
          await t.settle();
          expect(activeOf(t.el)).toBe(1);
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(activeOf(t.el)).toBe(0);
          await t.user.keyboard('{ArrowRight}{ArrowRight}');
          await t.settle();
          expect(activeOf(t.el), 'past the last tag: back in the input').toBe(-1);
          await t.user.keyboard('{ArrowLeft}{Backspace}');
          await t.settle();
          expect(tagsOf(t.el)).toBe('ada');
          expect(activeOf(t.el)).toBe(0);
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(tagsOf(t.el)).toBe('');
        },
      },
      {
        name: 'Home, End and Escape; typing drops the selection',
        props: { defaultValue: ['a', 'b', 'c'] },
        run: async (t) => {
          inputOf(t.el).focus();
          await t.user.keyboard('{ArrowLeft}{Home}');
          await t.settle();
          expect(activeOf(t.el)).toBe(0);
          await t.user.keyboard('{End}');
          await t.settle();
          expect(activeOf(t.el)).toBe(2);
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(activeOf(t.el)).toBe(-1);
          await t.user.keyboard('{ArrowLeft}x');
          await t.settle();
          expect(activeOf(t.el)).toBe(-1);
          expect(inputOf(t.el).value).toBe('x');
        },
      },
      {
        name: 'right to left: the arrows follow the reading direction',
        props: { dir: 'rtl' },
        run: async (t) => {
          inputOf(t.el).focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(activeOf(t.el)).toBe(1);
        },
      },
    ],
  },
}));

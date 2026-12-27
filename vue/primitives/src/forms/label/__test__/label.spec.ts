import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const labelOf = (el: HTMLElement) => el.querySelector<HTMLLabelElement>('[data-label]')!;
const wrapOf = (el: HTMLElement) => el.querySelector<HTMLLabelElement>('[data-wrap]')!;
const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('#email')!;

function mousedown(target: Element, detail: number): MouseEvent {
  const event = new MouseEvent('mousedown', { detail, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

runComponentSpec(defineComponentSpec({
  name: 'label',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: labelOf,

  render: [
    {
      name: 'renders a label for the control, which it names',
      run: (t) => {
        expect(t.target.tagName).toBe('LABEL');
        expect((t.target as HTMLLabelElement).htmlFor).toBe('email');
        expect(inputOf(t.el).labels![0]).toBe(t.target);
      },
    },
    {
      name: 'a click focuses the control; a wrapping label toggles its checkbox',
      run: async (t) => {
        await t.user.click(t.target);
        expect(document.activeElement).toBe(inputOf(t.el));
        await t.user.click(wrapOf(t.el));
        await t.settle();
        expect(t.el.querySelector('[data-subscribed]')!.textContent).toBe('true');
      },
    },
    {
      name: 'without for, a click does not move focus',
      props: { withFor: false },
      run: async (t) => {
        expect(t.target.hasAttribute('for')).toBe(false);
        await t.user.click(t.target);
        expect(document.activeElement).not.toBe(inputOf(t.el));
      },
    },
    {
      name: 'a double click does not select the text; a single click is left alone',
      run: (t) => {
        expect(mousedown(t.target, 1).defaultPrevented).toBe(false);
        expect(mousedown(t.target, 2).defaultPrevented).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
  ],

  ssr: {
    check: html => expect(html).toContain('for="email"'),
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      expect(document.activeElement).toBe(inputOf(t.el));
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'for a control and wrapping one' },
    ],
    keyboard: [],
  },
}));

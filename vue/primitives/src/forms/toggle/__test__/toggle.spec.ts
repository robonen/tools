import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const pressedOf = (el: HTMLElement) => el.getAttribute('aria-pressed');
const formOf = (el: HTMLElement) => el.querySelector('form')!;

runComponentSpec(defineComponentSpec({
  name: 'toggle',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[aria-pressed]')!,

  render: [
    {
      name: 'renders a toggle button, off',
      run: (t) => {
        expect(t.target.tagName).toBe('BUTTON');
        expect(t.target.getAttribute('type')).toBe('button');
        expect(t.target.getAttribute('role')).toBeNull();
        expect(pressedOf(t.target)).toBe('false');
        expect(t.target.dataset.state).toBe('off');
      },
    },
    {
      name: 'toggles on click',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(pressedOf(t.target)).toBe('true');
        expect(t.target.dataset.state).toBe('on');
        await t.user.click(t.target);
        await t.settle();
        expect(pressedOf(t.target)).toBe('false');
      },
    },
    {
      name: 'starts on from its default',
      props: { defaultPressed: true },
      run: t => expect(pressedOf(t.target)).toBe('true'),
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLButtonElement).disabled).toBe(true);
        expect(t.target.dataset.disabled).toBe('');
        t.target.click();
        await t.settle();
        expect(pressedOf(t.target)).toBe('false');
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('true');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'submits "on" with the form while on',
      props: { name: 'bold', defaultPressed: true },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('bold')).toBe('on');
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('bold')).toBeNull();
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'bold' },
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(pressedOf(t.target)).toBe('true');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(pressedOf(t.target)).toBe('false');
        expect(new FormData(formOf(t.el)).get('bold')).toBeNull();
      },
    },
    {
      name: 'is required for the form',
      props: { name: 'bold', required: true },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(t.target);
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
    {
      name: 'renders no form input without a name',
      run: t => expect(t.el.querySelector('input')).toBeNull(),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-pressed="false"');
      expect(html).toContain('data-state="off"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(pressedOf(t.target)).toBe('true');
    },
  },

  agent: {
    kind: 'toggle',
    label: 'Bold',
    state: { pressed: false, actions: ['setPressed'] },
    steps: [
      { action: 'setPressed', args: [true], state: { pressed: true } },
      { action: 'setPressed', args: [false], state: { pressed: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'off' },
      { name: 'on', props: { defaultPressed: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'bold', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the toggle',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
        },
      },
      {
        name: 'Space toggles',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(pressedOf(t.target)).toBe('true');
        },
      },
      {
        name: 'Enter toggles',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(pressedOf(t.target)).toBe('true');
        },
      },
    ],
  },
}));

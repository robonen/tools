import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const checkedOf = (el: HTMLElement) => el.getAttribute('aria-checked');
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const thumbOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="switch"] span')!;

runComponentSpec(defineComponentSpec({
  name: 'switch',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="switch"]')!,

  render: [
    {
      name: 'renders a switch button with its state on the root and the thumb',
      run: (t) => {
        expect(t.target.tagName).toBe('BUTTON');
        expect(t.target.getAttribute('type')).toBe('button');
        expect(checkedOf(t.target)).toBe('false');
        expect(t.target.dataset.state).toBe('unchecked');
        expect(thumbOf(t.el).dataset.state).toBe('unchecked');
      },
    },
    {
      name: 'toggles on click',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(thumbOf(t.el).dataset.state).toBe('checked');
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
      },
    },
    {
      name: 'starts on from its default',
      props: { defaultChecked: true },
      run: t => expect(checkedOf(t.target)).toBe('true'),
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLButtonElement).disabled).toBe(true);
        expect(t.target.dataset.disabled).toBe('');
        expect(thumbOf(t.el).dataset.disabled).toBe('');
        t.target.click();
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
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
      name: 'submits its value with the form while on',
      props: { name: 'wifi', defaultChecked: true },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('wifi')).toBe('true');
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('wifi')).toBeNull();
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'wifi' },
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
        expect(new FormData(formOf(t.el)).get('wifi')).toBeNull();
      },
    },
    {
      name: 'is required for the form',
      props: { name: 'wifi', required: true },
      run: (t) => {
        expect(t.target.getAttribute('aria-required')).toBe('true');
        expect(formOf(t.el).checkValidity()).toBe(false);
      },
    },
    {
      name: 'renders no form input without a name',
      run: t => expect(t.el.querySelector('input')).toBeNull(),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="switch"');
      expect(html).toContain('aria-checked="false"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(checkedOf(t.target)).toBe('true');
    },
  },

  agent: {
    kind: 'switch',
    label: 'Wi-Fi',
    state: { checked: false, actions: ['setChecked'] },
    steps: [
      { action: 'setChecked', args: [true], state: { checked: true } },
      { action: 'setChecked', args: [false], state: { checked: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'off' },
      { name: 'on', props: { defaultChecked: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'wifi', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the switch',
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
          expect(checkedOf(t.target)).toBe('true');
        },
      },
      {
        name: 'Enter toggles',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
    ],
  },
}));

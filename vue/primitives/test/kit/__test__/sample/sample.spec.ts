import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../..';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const checkedOf = (el: HTMLElement) => el.getAttribute('aria-checked');

runComponentSpec(defineComponentSpec({
  name: 'sample-switch',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="switch"]')!,

  render: [
    {
      name: 'renders the switch role, state and thumb',
      run: (t) => {
        expect(t.target.tagName).toBe('BUTTON');
        expect(checkedOf(t.target)).toBe('false');
        expect(t.target.dataset.state).toBe('unchecked');
        expect(t.target.querySelector('span')!.dataset.state).toBe('unchecked');
      },
    },
    {
      name: 'toggles on click',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(t.target.querySelector('span')!.dataset.state).toBe('checked');
      },
    },
    {
      name: 'starts checked from defaultChecked',
      props: { defaultChecked: true },
      run: t => expect(checkedOf(t.target)).toBe('true'),
    },
    {
      name: 'does not toggle while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLButtonElement).disabled).toBe(true);
        expect(t.target.dataset.disabled).toBe('');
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

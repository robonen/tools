import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const sepOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-separator]')!;

runComponentSpec(defineComponentSpec({
  name: 'separator',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: sepOf,

  render: [
    {
      name: 'renders role="separator" and data-orientation="horizontal" by default without aria-orientation',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('separator');
        expect(t.target.getAttribute('data-orientation')).toBe('horizontal');
        expect(t.target.hasAttribute('aria-orientation')).toBe(false);
      },
    },
    {
      name: 'toggles vertical aria-orientation and switches to role="none" when decorative',
      run: async (t) => {
        await t.user.click(t.el.querySelector<HTMLElement>('[data-flip-orient]')!);
        await t.settle();
        expect(t.target.getAttribute('data-orientation')).toBe('vertical');
        expect(t.target.getAttribute('aria-orientation')).toBe('vertical');

        await t.user.click(t.el.querySelector<HTMLElement>('[data-flip-deco]')!);
        await t.settle();
        expect(t.target.getAttribute('role')).toBe('none');
        expect(t.target.hasAttribute('aria-orientation')).toBe(false);
        expect(t.target.getAttribute('data-orientation')).toBe('vertical');
      },
    },
    {
      name: 'preserves custom classes on user element in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('custom-sep-line')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="separator"');
      expect(html).toContain('data-orientation="horizontal"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.el.querySelector<HTMLElement>('[data-flip-orient]')!);
      await t.settle();
      expect(t.target.getAttribute('aria-orientation')).toBe('vertical');
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'horizontal semantic separator' },
      { name: 'vertical semantic separator', props: { orientation: 'vertical' } },
      { name: 'vertical decorative separator', props: { orientation: 'vertical', decorative: true } },
    ],
    keyboard: [],
  },
}));

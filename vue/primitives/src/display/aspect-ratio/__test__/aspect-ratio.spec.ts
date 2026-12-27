import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const wrapperOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-aspect-ratio-wrapper]')!;
const contentOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-aspect-ratio="true"]')!;
const geometryOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-geometry]')!.textContent!.trim();

runComponentSpec(defineComponentSpec({
  name: 'aspect-ratio',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: contentOf,

  render: [
    {
      name: 'reserves padding-bottom on the wrapper and routes fallthrough attrs onto the inner content element',
      run: (t) => {
        const wrapper = wrapperOf(t.el);
        const content = contentOf(t.el);

        expect(wrapper.style.position).toBe('relative');
        expect(wrapper.style.width).toBe('100%');
        expect(wrapper.style.paddingBottom).toBe('56.25%');
        expect(wrapper.hasAttribute('data-frame')).toBe(false);
        expect(wrapper.id).toBe('');

        expect(content.style.position).toBe('absolute');
        expect(content.id).toBe('hero-frame');
        expect(content.hasAttribute('data-frame')).toBe(true);
        expect(content.classList.contains('frame-box')).toBe(true);
        expect(geometryOf(t.el)).toBe('1.7778|56.25');
      },
    },
    {
      name: 'recomputes wrapper padding-bottom and slot ratio/aspect when ratio changes at runtime',
      run: async (t) => {
        await t.user.click(t.el.querySelector<HTMLElement>('[data-set-square]')!);
        await t.settle();
        expect(wrapperOf(t.el).style.paddingBottom).toBe('100%');
        expect(geometryOf(t.el)).toBe('1.0000|100.00');

        await t.user.click(t.el.querySelector<HTMLElement>('[data-set-classic]')!);
        await t.settle();
        expect(wrapperOf(t.el).style.paddingBottom).toBe('75%');
        expect(geometryOf(t.el)).toBe('1.3333|75.00');
      },
    },
    {
      name: 'merges inner content bindings and fallthrough classes onto the user element in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.tagName).toBe('FIGURE');
        expect(t.target.classList.contains('frame-box')).toBe(true);
        expect(t.target.classList.contains('custom-figure')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-aspect-ratio-wrapper');
      expect(html).toContain('56.25%');
      expect(html).toContain('data-aspect-ratio="true"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.el.querySelector<HTMLElement>('[data-set-square]')!);
      await t.settle();
      expect(wrapperOf(t.el).style.paddingBottom).toBe('100%');
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'widescreen 16:9 image frame' },
      { name: 'square 1:1 image frame', props: { initialRatio: 1 } },
    ],
    keyboard: [],
  },
}));

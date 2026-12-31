import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const viewportOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-carousel-viewport]')!;
const prevOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.prev')!;
const nextOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.next')!;
const slidesOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-carousel-slide]')];
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;

runComponentSpec(defineComponentSpec({
  name: 'carousel',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: viewportOf,

  render: [
    {
      name: 'renders WAI-ARIA carousel slides and navigates with prev/next and indicators',
      run: async (t) => {
        expect(slidesOf(t.el)).toHaveLength(4);
        expect(prevOf(t.el).disabled).toBe(true);
        expect(nextOf(t.el).disabled).toBe(false);
        expect(slidesOf(t.el)[0]!.hasAttribute('data-active')).toBe(true);

        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(outputOf(t.el)).toBe('1');
        expect(prevOf(t.el).disabled).toBe(false);

        const dot4 = t.el.querySelector<HTMLButtonElement>('button[aria-label="Go to slide 4"]')!;
        await t.user.click(dot4);
        await t.settle();
        expect(outputOf(t.el)).toBe('3');
        expect(nextOf(t.el).disabled).toBe(true);
      },
    },
    {
      name: 'wraps around when loop is enabled',
      props: { loop: true },
      run: async (t) => {
        expect(prevOf(t.el).disabled).toBe(false);
        await t.user.click(prevOf(t.el));
        await t.settle();
        expect(outputOf(t.el)).toBe('3');
        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(outputOf(t.el)).toBe('0');
      },
    },
    {
      name: 'virtualizes 5,000 slides mounting only the visible window + overscan',
      props: { virtualized: true },
      run: async (t) => {
        const mounted = slidesOf(t.el);
        expect(mounted.length).toBeGreaterThan(0);
        expect(mounted.length).toBeLessThan(20);
        expect(mounted[0]!.getAttribute('aria-label')).toContain('of 5000');

        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(outputOf(t.el)).toBe('1');
      },
    },
    {
      name: 'reverses ArrowLeft/ArrowRight in RTL',
      props: { dir: 'rtl' },
      run: async (t) => {
        viewportOf(t.el).focus();
        await t.user.keyboard('{ArrowLeft}');
        await t.settle();
        expect(outputOf(t.el)).toBe('1');
      },
    },
  ],

  ssr: {
    afterHydrate: async (t) => {
      expect(slidesOf(t.el)).toHaveLength(4);
      await t.user.click(nextOf(t.el));
      await t.settle();
      expect(outputOf(t.el)).toBe('1');
    },
  },

  agent: {
    kind: 'carousel',
    label: 'Photo gallery',
    state: { value: 0, count: 4, canPrev: false, canNext: true },
    steps: [
      { action: 'next', state: { value: 1, canPrev: true } },
      { action: 'setValue', args: [3], state: { value: 3, canNext: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'default horizontal' },
      { name: 'virtualized 5,000 slides', props: { virtualized: true } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [{
      name: 'ArrowRight/Left, Home, and End navigate slides',
      run: async (t) => {
        viewportOf(t.el).focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(outputOf(t.el)).toBe('1');

        await t.user.keyboard('{End}');
        await t.settle();
        expect(outputOf(t.el)).toBe('3');

        await t.user.keyboard('{Home}');
        await t.settle();
        expect(outputOf(t.el)).toBe('0');
      },
    }],
  },
}));

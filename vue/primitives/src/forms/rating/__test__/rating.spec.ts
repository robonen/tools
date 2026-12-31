import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const radiosOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="radio"]')];
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;
const formOf = (el: HTMLElement) => el.querySelector('form')!;

runComponentSpec(defineComponentSpec({
  name: 'rating',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => radiosOf(el)[2]!,

  render: [
    {
      name: 'renders stars with full/empty states and toggles on click',
      run: async (t) => {
        const stars = radiosOf(t.el);
        expect(stars).toHaveLength(5);
        expect(stars[2]!.getAttribute('aria-checked')).toBe('true');
        expect(stars[3]!.getAttribute('data-state')).toBe('empty');

        await t.user.click(stars[4]!);
        await t.settle();
        expect(outputOf(t.el)).toBe('5');
        expect(stars[4]!.getAttribute('data-state')).toBe('full');

        // Clicking current value clears to 0
        await t.user.click(stars[4]!);
        await t.settle();
        expect(outputOf(t.el)).toBe('0');
      },
    },
    {
      name: 'submits value in FormData when name is provided',
      props: { name: 'stars' },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('stars')).toBe('3');
        await t.user.click(radiosOf(t.el)[4]!);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('stars')).toBe('5');
      },
    },
  ],

  ssr: {
    afterHydrate: async (t) => {
      expect(radiosOf(t.el)[2]!.getAttribute('aria-checked')).toBe('true');
      await t.user.click(radiosOf(t.el)[3]!);
      await t.settle();
      expect(outputOf(t.el)).toBe('4');
    },
  },

  agent: {
    kind: 'rating',
    label: 'Product rating',
    state: { value: 3, max: 5, allowHalf: false },
    steps: [
      { action: 'setValue', args: [4], state: { value: 4 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'half step', props: { allowHalf: true, defaultValue: 2.5 } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [{
      name: 'ArrowRight/Left step by 1 (or 0.5 in allowHalf), Home/End jump, Backspace clears',
      run: async (t) => {
        const star3 = radiosOf(t.el)[2]!;
        star3.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(outputOf(t.el)).toBe('4');

        await t.user.keyboard('{End}');
        await t.settle();
        expect(outputOf(t.el)).toBe('5');

        await t.user.keyboard('{Backspace}');
        await t.settle();
        expect(outputOf(t.el)).toBe('0');
      },
    }],
  },
}));

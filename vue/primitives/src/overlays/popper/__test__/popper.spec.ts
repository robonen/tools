import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const contentOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.content')!;
const wrapperOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-popper-content-wrapper]')!;
const rect = (el: Element) => el.getBoundingClientRect();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function placed(t: SpecContext) {
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'popper',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'places the content below the anchor, centered, and reports it',
      run: async (t) => {
        await placed(t);
        const content = contentOf(t.el);
        expect(content.getAttribute('data-side')).toBe('bottom');
        expect(content.getAttribute('data-align')).toBe('center');
        // The arrow's height keeps it off the anchor.
        expect(Math.round(rect(content).top - rect(t.target).bottom)).toBe(5);
        expect(Math.round(rect(content).left + rect(content).width / 2)).toBe(Math.round(rect(t.target).left + rect(t.target).width / 2));
        expect(t.el.querySelector('[data-placed]')!.textContent).not.toBe('0');
      },
    },
    {
      name: 'takes a side, an alignment and an offset',
      props: { side: 'top', align: 'start', sideOffset: 8 },
      run: async (t) => {
        await placed(t);
        const content = contentOf(t.el);
        expect(content.getAttribute('data-side')).toBe('top');
        expect(content.getAttribute('data-align')).toBe('start');
        expect(Math.round(rect(t.target).top - rect(content).bottom)).toBe(8 + 5);
        expect(Math.round(rect(content).left)).toBe(Math.round(rect(t.target).left));
      },
    },
    {
      name: 'flips to the other side when there is no room',
      props: { atBottom: true },
      run: async (t) => {
        await placed(t);
        expect(contentOf(t.el).getAttribute('data-side')).toBe('top');
        expect(rect(contentOf(t.el)).bottom).toBeLessThanOrEqual(rect(t.target).top);
      },
    },
    {
      name: 'gives the anchor size and transform origin to the wrapper',
      run: async (t) => {
        await placed(t);
        const style = wrapperOf(t.el).style;
        expect(style.getPropertyValue('--popper-anchor-width')).toBe(`${rect(t.target).width}px`);
        expect(style.getPropertyValue('--popper-available-height')).toMatch(/px$/);
        expect(style.getPropertyValue('--popper-transform-origin')).not.toBe('');
      },
    },
    {
      name: 'points the arrow at the anchor',
      run: async (t) => {
        await placed(t);
        const arrow = wrapperOf(t.el).querySelector('svg')!;
        expect(arrow.getAttribute('viewBox')).toBe('0 0 12 6');
        expect(getComputedStyle(arrow.parentElement!).visibility).not.toBe('hidden');
        expect(Math.round(rect(arrow).top)).toBeLessThanOrEqual(Math.round(rect(contentOf(t.el)).top));
      },
    },
    {
      name: 'puts its attributes on the content, not the wrapper',
      usages: ['component', 'template'],
      run: async (t) => {
        await placed(t);
        expect(wrapperOf(t.el).classList.contains('content')).toBe(false);
        expect(contentOf(t.el).parentElement).toBe(wrapperOf(t.el));
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
  ],

  ssr: {
    check: html => expect(html).toContain('data-popper-content-wrapper'),
    afterHydrate: async (t) => {
      await placed(t);
      expect(contentOf(t.el).getAttribute('data-side')).toBe('bottom');
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'placed', run: placed },
      { name: 'flipped', props: { atBottom: true }, run: placed },
    ],
    keyboard: [],
  },
}));

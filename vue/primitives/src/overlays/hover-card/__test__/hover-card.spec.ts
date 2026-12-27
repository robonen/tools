import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const cardOf = () => document.querySelector<HTMLElement>('.content');
const outsideOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.outside')!;
const openOf = (el: HTMLElement) => el.querySelector('[data-open]')!.textContent;
const rect = (el: Element) => el.getBoundingClientRect();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function placed(t: SpecContext) {
  await t.settle();
  await frame();
  await t.settle();
}

async function hoverIt(t: SpecContext) {
  await t.user.hover(t.target);
  await placed(t);
}

runComponentSpec(defineComponentSpec({
  name: 'hover card',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-hover-card-trigger]')!,
  hover: true,

  render: [
    {
      name: 'hovering the trigger opens the card below it, in a portal',
      run: async (t) => {
        expect(cardOf()).toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('closed');
        await hoverIt(t);
        const card = cardOf()!;
        expect(t.el.contains(card)).toBe(false);
        expect(t.target.getAttribute('data-state')).toBe('open');
        expect(card.getAttribute('data-state')).toBe('open');
        expect(card.getAttribute('data-side')).toBe('bottom');
        expect(rect(card).top).toBeGreaterThanOrEqual(rect(t.target).bottom);
        expect(openOf(t.el)).toBe('true');
      },
    },
    {
      name: 'carries the --hover-card-* variables and the arrow',
      run: async (t) => {
        await hoverIt(t);
        const card = cardOf()!;
        expect(getComputedStyle(card).getPropertyValue('--hover-card-trigger-width').trim()).toBe(`${rect(t.target).width}px`);
        expect(card.querySelector('svg')).not.toBeNull();
      },
    },
    {
      name: 'the pointer can move from the trigger onto the card',
      run: async (t) => {
        await hoverIt(t);
        await t.user.hover(cardOf()!);
        await wait(50);
        await t.settle();
        expect(cardOf()).not.toBeNull();
        expect(openOf(t.el)).toBe('true');
      },
    },
    {
      name: 'the pointer leaving for elsewhere closes it',
      run: async (t) => {
        await hoverIt(t);
        await t.user.hover(outsideOf(t.el));
        await wait(50);
        await t.settle();
        expect(cardOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'waits for the open delay',
      props: { openDelay: 150 },
      run: async (t) => {
        await t.user.hover(t.target);
        await t.settle();
        expect(cardOf()).toBeNull();
        await wait(200);
        await t.settle();
        expect(cardOf()).not.toBeNull();
      },
    },
    {
      name: 'focus opens it, its links stay out of the Tab order, blur closes it',
      run: async (t) => {
        t.target.focus();
        await placed(t);
        expect(cardOf()).not.toBeNull();
        expect(cardOf()!.querySelector('a')!.getAttribute('tabindex')).toBe('-1');
        t.target.blur();
        await t.settle();
        expect(cardOf()).toBeNull();
      },
    },
    {
      name: 'Escape closes it',
      run: async (t) => {
        await hoverIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(cardOf()).toBeNull();
      },
    },
    {
      name: 'starts open from its default',
      props: { defaultOpen: true },
      run: async (t) => {
        await placed(t);
        expect(cardOf()).not.toBeNull();
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        await hoverIt(t);
        expect(cardOf()!.tagName).toBe('SECTION');
      },
    },
  ],

  ssr: {
    check: html => expect(html).toContain('data-hover-card-trigger'),
    afterHydrate: async (t) => {
      await hoverIt(t);
      expect(cardOf()).not.toBeNull();
    },
  },

  agent: {
    kind: 'hover-card',
    label: 'Ada',
    state: { open: false },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
      { action: 'setOpen', args: [false], state: { open: false } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed' },
      { name: 'open', run: hoverIt },
    ],
    keyboard: [
      {
        name: 'focus opens it; Escape closes it, focus stays on the trigger',
        run: async (t) => {
          t.target.focus();
          await placed(t);
          expect(cardOf()).not.toBeNull();
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(cardOf()).toBeNull();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

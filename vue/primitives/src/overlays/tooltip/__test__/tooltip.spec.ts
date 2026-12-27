import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const tipOf = () => document.querySelector<HTMLElement>('.content');
const labelOf = () => document.querySelector<HTMLElement>('[role="tooltip"]');
const outsideOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.outside')!;
const otherOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.other')!;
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
  await wait(10);
  await placed(t);
}

runComponentSpec(defineComponentSpec({
  name: 'tooltip',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-tooltip-trigger]')!,
  hover: true,

  render: [
    {
      name: 'hovering the trigger opens the tooltip above it, in a portal, describing the trigger',
      run: async (t) => {
        expect(tipOf()).toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('closed');
        expect(t.target.hasAttribute('aria-describedby')).toBe(false);
        await hoverIt(t);
        const tip = tipOf()!;
        expect(t.el.contains(tip)).toBe(false);
        expect(t.target.getAttribute('data-state')).not.toBe('closed');
        expect(tip.getAttribute('data-side')).toBe('top');
        expect(rect(tip).bottom).toBeLessThanOrEqual(rect(t.target).top);
        const label = labelOf()!;
        expect(t.target.getAttribute('aria-describedby')).toBe(label.id);
        expect(label.textContent!.trim()).toBe('Save the file');
        expect(openOf(t.el)).toBe('true');
      },
    },
    {
      name: 'carries the --tooltip-* variables and the arrow',
      run: async (t) => {
        await hoverIt(t);
        const tip = tipOf()!;
        expect(getComputedStyle(tip).getPropertyValue('--tooltip-trigger-width').trim()).toBe(`${rect(t.target).width}px`);
        expect(tip.querySelector('svg')).not.toBeNull();
      },
    },
    {
      name: 'the pointer can move from the trigger onto the tooltip',
      run: async (t) => {
        await hoverIt(t);
        await t.user.hover(tipOf()!);
        await wait(50);
        await t.settle();
        expect(tipOf()).not.toBeNull();
      },
    },
    {
      name: 'with hovering disabled, leaving the trigger closes it',
      props: { disableHoverableContent: true },
      run: async (t) => {
        await hoverIt(t);
        await t.user.hover(tipOf()!);
        await wait(50);
        await t.settle();
        expect(tipOf()).toBeNull();
      },
    },
    {
      name: 'the pointer leaving for elsewhere closes it',
      run: async (t) => {
        await hoverIt(t);
        await t.user.hover(outsideOf(t.el));
        await wait(50);
        await t.settle();
        expect(tipOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'waits for the delay',
      props: { delayDuration: 150 },
      run: async (t) => {
        await t.user.hover(t.target);
        await t.settle();
        expect(tipOf()).toBeNull();
        await wait(200);
        await placed(t);
        expect(tipOf()).not.toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('delayed-open');
      },
    },
    {
      name: 'focus opens it, blur closes it',
      run: async (t) => {
        await t.user.tab();
        await placed(t);
        expect(document.activeElement).toBe(t.target);
        expect(t.target.getAttribute('data-state')).toBe('instant-open');
        expect(tipOf()).not.toBeNull();
        await t.user.tab();
        await t.settle();
        expect(document.activeElement).toBe(otherOf(t.el));
        expect(tipOf()).toBeNull();
      },
    },
    {
      name: 'pressing the trigger closes it',
      run: async (t) => {
        await hoverIt(t);
        await t.user.click(t.target);
        await t.settle();
        expect(tipOf()).toBeNull();
      },
    },
    {
      name: 'Escape closes it',
      run: async (t) => {
        await hoverIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(tipOf()).toBeNull();
      },
    },
    {
      name: 'starts open from its default',
      props: { defaultOpen: true },
      run: async (t) => {
        await placed(t);
        expect(tipOf()).not.toBeNull();
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        await hoverIt(t);
        expect(tipOf()!.tagName).toBe('SECTION');
      },
    },
  ],

  ssr: {
    check: html => expect(html).toContain('data-tooltip-trigger'),
    afterHydrate: async (t) => {
      await hoverIt(t);
      expect(tipOf()).not.toBeNull();
    },
  },

  agent: {
    kind: 'tooltip',
    label: 'Save',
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
        name: 'Tab opens it; Escape closes it, focus stays on the trigger',
        run: async (t) => {
          await t.user.tab();
          await placed(t);
          expect(tipOf()).not.toBeNull();
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(tipOf()).toBeNull();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

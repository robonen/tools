import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const panelOf = () => document.querySelector<HTMLElement>('[role="dialog"]');
const inputOf = () => panelOf()!.querySelector<HTMLInputElement>('input')!;
const doneOf = () => [...panelOf()!.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent!.trim() === 'Done')!;
const outsideOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.outside')!;
const openOf = (el: HTMLElement) => el.querySelector('[data-open]')!.textContent;
const guards = () => document.querySelectorAll('[data-focus-guard]').length;
const rect = (el: Element) => el.getBoundingClientRect();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openIt(t: SpecContext) {
  await t.user.click(t.target);
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'popover',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'opens a non-modal dialog in a portal below the trigger, named by it, focus inside',
      run: async (t) => {
        expect(panelOf()).toBeNull();
        expect(t.target.getAttribute('aria-haspopup')).toBe('dialog');
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        await openIt(t);
        const panel = panelOf()!;
        expect(t.el.contains(panel)).toBe(false);
        expect(panel.hasAttribute('aria-modal')).toBe(false);
        expect(panel.getAttribute('aria-labelledby')).toBe(t.target.id);
        expect(t.target.getAttribute('aria-controls')).toBe(panel.id);
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(panel.getAttribute('data-state')).toBe('open');
        expect(panel.getAttribute('data-side')).toBe('bottom');
        expect(rect(panel).top).toBeGreaterThanOrEqual(rect(t.target).bottom);
        expect(document.activeElement).toBe(inputOf());
      },
    },
    {
      name: 'carries the --popover-* variables and the arrow',
      run: async (t) => {
        await openIt(t);
        const panel = panelOf()!;
        expect(panel.style.getPropertyValue('--popover-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(getComputedStyle(panel).getPropertyValue('--popover-trigger-width').trim()).toBe(`${rect(t.target).width}px`);
        expect(panel.querySelector('svg')).not.toBeNull();
      },
    },
    {
      name: 'Close closes it; focus returns to the trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.click(doneOf());
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'Escape closes it; focus returns to the trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'a click outside closes it and keeps focus where it went',
      run: async (t) => {
        await openIt(t);
        await t.user.click(outsideOf(t.el));
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(document.activeElement).toBe(outsideOf(t.el));
      },
    },
    {
      name: 'the trigger closes it again (not a dismissal and a reopen)',
      run: async (t) => {
        await openIt(t);
        await t.user.click(t.target);
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'focus guards sit at the page edges while it is open',
      run: async (t) => {
        expect(guards()).toBe(0);
        await openIt(t);
        expect(guards()).toBe(2);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(guards()).toBe(0);
      },
    },
    {
      name: 'modal: marked modal, traps Tab, hides the page',
      props: { modal: true },
      run: async (t) => {
        await openIt(t);
        const panel = panelOf()!;
        expect(panel.getAttribute('aria-modal')).toBe('true');
        expect(t.target.closest('[aria-hidden="true"]')).not.toBeNull();
        await t.user.tab();
        expect(document.activeElement).toBe(doneOf());
        await t.user.tab();
        expect(document.activeElement).toBe(inputOf());
      },
    },
    {
      name: 'an anchor places it instead of the trigger',
      props: { anchored: true },
      run: async (t) => {
        await openIt(t);
        const anchor = t.el.querySelector<HTMLElement>('.anchor')!;
        expect(Math.round(rect(panelOf()!).top)).toBeGreaterThanOrEqual(Math.round(rect(anchor).bottom));
      },
    },
    {
      name: 'starts open from its default',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(panelOf()).not.toBeNull();
        expect(openOf(t.el)).toBe('true');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        await openIt(t);
        expect(panelOf()!.tagName).toBe('SECTION');
      },
    },
  ],

  ssr: {
    check: html => expect(html).toContain('aria-haspopup="dialog"'),
    afterHydrate: async (t) => {
      await openIt(t);
      expect(document.activeElement).toBe(inputOf());
    },
  },

  agent: {
    kind: 'popover',
    label: 'Settings',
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
      { name: 'open', run: openIt },
      { name: 'open, modal', props: { modal: true }, run: openIt },
    ],
    keyboard: [
      {
        name: 'Enter opens it with focus inside; Escape gives focus back',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(inputOf());
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

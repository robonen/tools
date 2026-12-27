import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const drawerOf = () => document.querySelector<HTMLElement>('[data-drawer]');
const openOf = (el: HTMLElement) => el.querySelector('[data-open]')!.textContent;
const doneOf = () => [...drawerOf()!.querySelectorAll<HTMLElement>('button')].find(b => b.textContent!.trim() === 'Done')!;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function openIt(t: SpecContext) {
  await t.user.click(t.target);
  await t.settle();
}

function pointer(el: Element, type: string, y: number) {
  el.dispatchEvent(new PointerEvent(type, { button: type === 'pointermove' ? -1 : 0, pointerId: 1, isPrimary: true, clientX: 100, clientY: y, bubbles: true, cancelable: true }));
}

runComponentSpec(defineComponentSpec({
  name: 'drawer',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'starts closed, without the panel',
      run: (t) => {
        expect(t.target.getAttribute('aria-haspopup')).toBe('dialog');
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        expect(drawerOf()).toBeNull();
      },
    },
    {
      name: 'opens a modal panel in a portal, named and described, from the bottom',
      run: async (t) => {
        await openIt(t);
        const drawer = drawerOf()!;
        expect(t.el.contains(drawer)).toBe(false);
        expect(drawer.getAttribute('role')).toBe('dialog');
        expect(drawer.getAttribute('aria-modal')).toBe('true');
        expect(drawer.getAttribute('data-drawer-direction')).toBe('bottom');
        expect(drawer.getAttribute('data-state')).toBe('open');
        expect(document.getElementById(drawer.getAttribute('aria-labelledby')!)!.textContent!.trim()).toBe('Filters');
        expect(document.getElementById(drawer.getAttribute('aria-describedby')!)!.textContent!.trim()).toBe('Narrow the results.');
        expect(document.querySelector('[data-drawer-overlay]')).not.toBeNull();
        expect(document.querySelector('[data-drawer-handle]')!.getAttribute('aria-hidden')).toBe('true');
        expect(document.getElementById('drawer')).not.toBeNull();
      },
    },
    {
      name: 'the close button closes it',
      run: async (t) => {
        await openIt(t);
        await t.user.click(doneOf());
        await t.settle();
        expect(drawerOf()?.getAttribute('data-state') ?? 'closed').toBe('closed');
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'Escape closes it and focus returns to the trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(openOf(t.el)).toBe('false');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'a swipe past the threshold closes it',
      run: async (t) => {
        await openIt(t);
        await wait(600);
        const drawer = drawerOf()!;
        pointer(drawer, 'pointerdown', 300);

        for (const y of [330, 360, 390]) {
          await wait(10);
          pointer(drawer, 'pointermove', y);
        }

        await wait(120);
        pointer(drawer, 'pointerup', 390);
        await t.settle();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'a tap on the handle closes it',
      run: async (t) => {
        await openIt(t);
        document.querySelector<HTMLElement>('[data-drawer-handle]')!.click();
        await wait(250);
        await t.settle();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'not dismissible: Escape and the handle keep it open',
      props: { dismissible: false },
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        document.querySelector<HTMLElement>('[data-drawer-handle]')!.click();
        await wait(250);
        await t.settle();
        expect(openOf(t.el)).toBe('true');
      },
    },
    {
      name: 'non-modal: no overlay, the page stays usable',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        expect(drawerOf()!.hasAttribute('aria-modal')).toBe(false);
        expect(document.querySelector('[data-drawer-overlay]')).toBeNull();
      },
    },
    {
      name: 'starts open from its default',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(drawerOf()!.getAttribute('data-state')).toBe('open');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
  ],

  ssr: {
    check: html => expect(html).toContain('aria-haspopup="dialog"'),
    afterHydrate: async (t) => {
      await openIt(t);
      expect(drawerOf()).not.toBeNull();
    },
  },

  agent: {
    kind: 'drawer',
    label: 'Filters',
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
      { name: 'open, non-modal', props: { modal: false }, run: openIt },
    ],
    keyboard: [
      {
        name: 'Enter opens it, Escape closes it and gives focus back',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(drawerOf()!.getAttribute('data-state')).toBe('open');
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

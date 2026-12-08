import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const dialogOf = () => document.querySelector<HTMLElement>('[role="dialog"]');
const overlayOf = () => document.querySelector<HTMLElement>('.overlay');
const nameInput = () => dialogOf()!.querySelector<HTMLInputElement>('input')!;
const doneOf = () => [...dialogOf()!.querySelectorAll<HTMLElement>('button')].find(b => b.textContent!.trim() === 'Done')!;
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function openIt(t: SpecContext) {
  await t.user.click(t.target);
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'dialog',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'starts closed, without the window',
      run: (t) => {
        expect(t.target.getAttribute('aria-haspopup')).toBe('dialog');
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        expect(t.target.hasAttribute('aria-controls')).toBe(false);
        expect(dialogOf()).toBeNull();
      },
    },
    {
      name: 'opens in a portal, named and described, with focus inside',
      run: async (t) => {
        await openIt(t);
        const dialog = dialogOf()!;
        expect(t.el.contains(dialog)).toBe(false);
        expect(dialog.getAttribute('aria-modal')).toBe('true');
        expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)!.textContent!.trim()).toBe('Edit profile');
        expect(document.getElementById(dialog.getAttribute('aria-describedby')!)!.textContent!.trim()).toBe('Change your public name.');
        expect(t.target.getAttribute('aria-controls')).toBe(dialog.id);
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(document.activeElement).toBe(nameInput());
        expect(overlayOf()).not.toBeNull();
      },
    },
    {
      name: 'Escape closes it and focus returns to the trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(dialogOf()).toBeNull();
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'the close button closes it',
      run: async (t) => {
        await openIt(t);
        await t.user.click(doneOf());
        await t.settle();
        expect(dialogOf()).toBeNull();
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
      },
    },
    {
      name: 'a pointer down outside closes a modal dialog',
      run: async (t) => {
        await openIt(t);
        overlayOf()!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
        await t.settle();
        expect(dialogOf()).toBeNull();
      },
    },
    {
      name: 'traps and loops Tab inside a modal dialog',
      run: async (t) => {
        await openIt(t);
        await t.user.tab();
        expect(document.activeElement).toBe(doneOf());
        await t.user.tab();
        expect(document.activeElement).toBe(nameInput());
        await t.user.tab({ shift: true });
        expect(document.activeElement).toBe(doneOf());
      },
    },
    {
      name: 'a modal dialog hides the page and locks its scroll',
      run: async (t) => {
        const overflow = getComputedStyle(document.body).overflow;
        await openIt(t);
        expect(t.el.closest('[aria-hidden="true"], [inert]') ?? t.el.querySelector('[aria-hidden="true"], [inert]')).not.toBeNull();
        expect(getComputedStyle(document.body).overflow).toBe('hidden');
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(getComputedStyle(document.body).overflow).toBe(overflow);
        expect(t.el.closest('[aria-hidden="true"]')).toBeNull();
      },
    },
    {
      name: 'opens, closes and opens again through the portal',
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        await openIt(t);
        expect(dialogOf()).not.toBeNull();
      },
    },
    {
      name: 'starts open from its default',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(dialogOf()).not.toBeNull();
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
      },
    },
    {
      name: 'updates v-model:open',
      usages: ['component', 'template'],
      run: async (t) => {
        await openIt(t);
        expect(t.el.querySelector('output')!.textContent).toBe('true');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'non-modal: no overlay, page stays usable, focus outside closes it',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        expect(dialogOf()!.hasAttribute('aria-modal')).toBe(false);
        expect(overlayOf()).toBeNull();
        const outside = t.el.querySelector<HTMLElement>('.outside')!;
        await t.user.click(outside);
        await t.settle();
        expect(dialogOf()).toBeNull();
        expect(document.activeElement).toBe(outside);
      },
    },
    {
      name: 'non-modal: the trigger closes it instead of reopening it',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        await openIt(t);
        expect(dialogOf()).toBeNull();
      },
    },
    {
      name: 'stays during its exit animation',
      run: async (t) => {
        const style = document.createElement('style');
        style.textContent = '@keyframes dialog-out { to { opacity: 0 } } .content[data-state="closed"] { animation: dialog-out 150ms }';
        document.head.append(style);

        try {
          await openIt(t);
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(dialogOf()?.dataset.state).toBe('closed');
          await wait(300);
          await t.settle();
          expect(dialogOf()).toBeNull();
        }
        finally {
          style.remove();
        }
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-haspopup="dialog"');
      expect(html).not.toContain('role="dialog"');
    },
    afterHydrate: async (t) => {
      await openIt(t);
      expect(dialogOf()).not.toBeNull();
    },
  },

  agent: {
    kind: 'dialog',
    label: 'Edit profile',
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
        name: 'Enter opens it with focus inside, Escape gives focus back',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(dialogOf()!.contains(document.activeElement)).toBe(true);
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

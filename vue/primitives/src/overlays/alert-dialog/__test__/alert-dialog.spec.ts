import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const alertOf = () => document.querySelector<HTMLElement>('[role="alertdialog"]');
const buttonOf = (name: string) => [...alertOf()!.querySelectorAll<HTMLButtonElement>('button')].find(b => b.textContent!.trim() === name)!;
const openOf = (el: HTMLElement) => el.querySelector('[data-open]')!.textContent;
const deletedOf = (el: HTMLElement) => el.querySelector('[data-deleted]')!.textContent;

async function openIt(t: SpecContext) {
  await t.user.click(t.target);
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'alert dialog',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('button')!,

  render: [
    {
      name: 'opens an alertdialog in a portal, named and described, focus on Cancel',
      run: async (t) => {
        expect(alertOf()).toBeNull();
        expect(t.target.getAttribute('aria-haspopup')).toBe('dialog');
        await openIt(t);
        const alert = alertOf()!;
        expect(t.el.contains(alert)).toBe(false);
        expect(alert.getAttribute('aria-modal')).toBe('true');
        expect(document.getElementById(alert.getAttribute('aria-labelledby')!)!.textContent!.trim()).toBe('Delete project');
        expect(document.getElementById(alert.getAttribute('aria-describedby')!)!.textContent!.trim()).toBe('It cannot be undone.');
        expect(document.activeElement).toBe(buttonOf('Cancel'));
        expect(buttonOf('Cancel').hasAttribute('data-alert-dialog-cancel')).toBe(true);
        expect(buttonOf('Delete').hasAttribute('data-alert-dialog-action')).toBe(true);
      },
    },
    {
      name: 'Cancel closes it without acting; focus returns to the trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.click(buttonOf('Cancel'));
        await t.settle();
        expect(alertOf()).toBeNull();
        expect(deletedOf(t.el)).toBe('false');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'Action runs its handler and closes it',
      run: async (t) => {
        await openIt(t);
        await t.user.click(buttonOf('Delete'));
        await t.settle();
        expect(alertOf()).toBeNull();
        expect(deletedOf(t.el)).toBe('true');
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'a pointer down outside does not close it',
      run: async (t) => {
        await openIt(t);
        document.querySelector('.overlay')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        await t.settle();
        expect(alertOf()).not.toBeNull();
      },
    },
    {
      name: 'Escape closes it',
      run: async (t) => {
        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(alertOf()).toBeNull();
      },
    },
    {
      name: 'traps Tab between the answers',
      run: async (t) => {
        await openIt(t);
        await t.user.tab();
        expect(document.activeElement).toBe(buttonOf('Delete'));
        await t.user.tab();
        expect(document.activeElement).toBe(buttonOf('Cancel'));
      },
    },
    {
      name: 'starts open from its default, focus on Cancel',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(alertOf()).not.toBeNull();
        expect(document.activeElement).toBe(buttonOf('Cancel'));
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
      expect(document.activeElement).toBe(buttonOf('Cancel'));
    },
  },

  agent: {
    kind: 'alert-dialog',
    label: 'Delete project',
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
    ],
    keyboard: [
      {
        name: 'Enter opens it on Cancel; Escape gives focus back',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(buttonOf('Cancel'));
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

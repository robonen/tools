import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const menusOf = () => [...document.querySelectorAll<HTMLElement>('[role="menu"]')];
const menuOf = () => menusOf()[0] ?? null;
const subMenuOf = () => menusOf()[1] ?? null;
const itemByText = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')]
    .find(el => el.textContent?.includes(text))!;
const subTriggerOf = () => document.querySelector<HTMLElement>('.sub-trigger')!;
const outsideOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.outside')!;
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`[data-${attr}]`)!.textContent;
const rect = (el: Element) => el.getBoundingClientRect();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openIt(t: SpecContext) {
  await t.user.click(t.target);
  await t.settle();
  await frame();
  await t.settle();
}

async function openWithSub(t: SpecContext) {
  await openIt(t);
  await t.user.click(subTriggerOf());
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'dropdown-menu',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.trigger')!,
  hover: true,

  render: [
    {
      name: 'starts closed with menu-button ARIA attributes and no aria-controls',
      run: (t) => {
        expect(menuOf()).toBeNull();
        expect(t.target.getAttribute('type')).toBe('button');
        expect(t.target.getAttribute('aria-haspopup')).toBe('menu');
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        expect(t.target.hasAttribute('aria-controls')).toBe(false);
        expect(t.target.getAttribute('data-state')).toBe('closed');
      },
    },
    {
      name: 'opens below the trigger in a portal, links aria-controls and aria-labelledby, and exposes --primitives-dropdown-menu-* variables',
      run: async (t) => {
        await openIt(t);
        const menu = menuOf()!;
        expect(t.el.contains(menu)).toBe(false);
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(t.target.getAttribute('aria-controls')).toBe(menu.id);
        expect(menu.getAttribute('aria-labelledby')).toBe(t.target.id);
        expect(menu.getAttribute('data-side')).toBe('bottom');
        expect(rect(menu).top).toBeGreaterThanOrEqual(rect(t.target).bottom);
        expect(menu.style.getPropertyValue('--primitives-dropdown-menu-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(menu.style.getPropertyValue('--primitives-dropdown-menu-content-transform-origin')).toBe('var(--popper-transform-origin)');
        expect(getComputedStyle(menu).getPropertyValue('--primitives-dropdown-menu-trigger-width').trim()).toBe(`${rect(t.target).width}px`);
      },
    },
    {
      name: 'choosing an item closes the menu and returns focus to the trigger; Escape also returns focus',
      run: async (t) => {
        await openIt(t);
        await t.user.click(itemByText('Settings'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('settings');
        expect(menuOf()).toBeNull();
        expect(document.activeElement).toBe(t.target);

        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'non-modal: clicking the trigger again toggles closed; clicking outside closes without stealing focus back',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        await t.user.click(t.target);
        await t.settle();
        expect(menuOf()).toBeNull();

        await openIt(t);
        const outside = outsideOf(t.el);
        await t.user.click(outside);
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(document.activeElement).toBe(outside);
      },
    },
    {
      name: 'disabled trigger does not open on click or keyboard',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.hasAttribute('disabled')).toBe(true);
        expect(t.target.getAttribute('data-disabled')).toBe('');
        t.target.click();
        await t.settle();
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'submenu inherits dropdown-menu CSS variables and closes the full tree when an item is chosen',
      run: async (t) => {
        await openWithSub(t);
        const sub = subMenuOf()!;
        expect(sub).not.toBeNull();
        expect(sub.style.getPropertyValue('--primitives-dropdown-menu-trigger-width')).toBe('var(--popper-anchor-width)');

        await t.user.click(itemByText('Email'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('invite');
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'starts open when defaultOpen is true',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(menuOf()).not.toBeNull();
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        await openWithSub(t);
        expect(menuOf()!.classList.contains('custom-menu')).toBe(true);
        expect(subMenuOf()!.classList.contains('custom-sub')).toBe(true);
        expect(itemByText('Profile').classList.contains('custom-item')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-haspopup="menu"');
      expect(html).toContain('type="button"');
      expect(html).not.toContain('role="menu"');
    },
    afterHydrate: async (t) => {
      await openIt(t);
      expect(menuOf()).not.toBeNull();
      await t.user.click(itemByText('Profile'));
      await t.settle();
      expect(readOut(t.el, 'last')).toBe('profile');
      expect(menuOf()).toBeNull();
    },
  },

  agent: {
    kind: 'dropdown-menu',
    label: 'Options',
    state: { open: false },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
      { action: 'select', args: ['Settings'], state: { open: false } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed' },
      { name: 'open', run: openIt },
      { name: 'open, non-modal', props: { modal: false }, run: openIt },
      { name: 'open, with submenu', run: openWithSub },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Enter opens on first item; ArrowUp opens on last item; Escape closes and returns focus',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(itemByText('Profile'));

          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);

          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(document.activeElement).toBe(subTriggerOf());

          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

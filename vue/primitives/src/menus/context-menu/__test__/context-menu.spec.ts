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

function rightClick(el: HTMLElement, x?: number, y?: number) {
  const box = el.getBoundingClientRect();
  const clientX = x ?? Math.round(box.left + 40);
  const clientY = y ?? Math.round(box.top + 30);
  el.dispatchEvent(new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
  }));
}

async function openIt(t: SpecContext) {
  rightClick(t.target);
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
  name: 'context-menu',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.trigger')!,
  hover: true,

  render: [
    {
      name: 'starts closed with pointer-events: auto and data-state="closed"',
      run: (t) => {
        expect(menuOf()).toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('closed');
        expect(t.target.style.pointerEvents).toBe('auto');
      },
    },
    {
      name: 'opens at the cursor coordinates in a portal on right-click and exposes --primitives-context-menu-* variables',
      run: async (t) => {
        const box = t.target.getBoundingClientRect();
        const x = Math.round(box.left + 48);
        const y = Math.round(box.top + 36);
        rightClick(t.target, x, y);
        await t.settle();
        await frame();
        await t.settle();

        const menu = menuOf()!;
        expect(t.el.contains(menu)).toBe(false);
        expect(t.target.getAttribute('data-state')).toBe('open');
        expect(menu.getAttribute('data-side')).toBe('right');
        expect(menu.getAttribute('data-align')).toBe('start');
        expect(Math.round(rect(menu).left)).toBeGreaterThanOrEqual(x);
        expect(Math.round(rect(menu).top)).toBeGreaterThanOrEqual(y - 1);
        expect(menu.style.getPropertyValue('--primitives-context-menu-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(menu.style.getPropertyValue('--primitives-context-menu-content-transform-origin')).toBe('var(--popper-transform-origin)');
      },
    },
    {
      name: 'choosing an item or pressing Escape closes the menu; disabled items do nothing',
      run: async (t) => {
        await openIt(t);
        itemByText('Paste').click();
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('none');
        expect(menuOf()).not.toBeNull();

        await t.user.click(itemByText('Copy'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('copy');
        expect(menuOf()).toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('closed');

        await openIt(t);
        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'non-modal: clicking outside closes without stealing focus',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        const outside = outsideOf(t.el);
        await t.user.click(outside);
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(document.activeElement).toBe(outside);
      },
    },
    {
      name: 'disabled trigger ignores right-click',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.getAttribute('data-disabled')).toBe('');
        rightClick(t.target);
        await t.settle();
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'submenu inherits context-menu CSS variables and closes the full tree when an item is chosen',
      run: async (t) => {
        await openWithSub(t);
        const sub = subMenuOf()!;
        expect(sub).not.toBeNull();
        expect(sub.style.getPropertyValue('--primitives-context-menu-trigger-width')).toBe('var(--popper-anchor-width)');

        await t.user.click(itemByText('Copy link'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('share');
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'starts open when defaultOpen is true',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(menuOf()).not.toBeNull();
        expect(t.target.getAttribute('data-state')).toBe('open');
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
        expect(itemByText('Cut').classList.contains('custom-item')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-state="closed"');
      expect(html).not.toContain('role="menu"');
    },
    afterHydrate: async (t) => {
      await openIt(t);
      expect(menuOf()).not.toBeNull();
      await t.user.click(itemByText('Cut'));
      await t.settle();
      expect(readOut(t.el, 'last')).toBe('cut');
      expect(menuOf()).toBeNull();
    },
  },

  agent: {
    kind: 'context-menu',
    label: 'Canvas',
    state: { open: false },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
      { action: 'select', args: ['Copy'], state: { open: false } },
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
        name: 'ArrowDown enters items, skips disabled, opens submenu with ArrowRight, and chooses with Enter',
        run: async (t) => {
          await openIt(t);
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(itemByText('Cut'));

          await t.user.keyboard('{ArrowDown}{ArrowDown}');
          expect(document.activeElement).toBe(itemByText('Show grid'));

          await t.user.keyboard('{End}{ArrowRight}');
          await t.settle();
          expect(subMenuOf()).not.toBeNull();
          expect(document.activeElement).toBe(itemByText('Copy link'));

          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'last')).toBe('share');
          expect(menuOf()).toBeNull();
        },
      },
    ],
  },
}));

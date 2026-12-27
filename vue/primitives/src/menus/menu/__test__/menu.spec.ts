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
const guards = () => document.querySelectorAll('[data-focus-guard]').length;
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
  name: 'menu',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.trigger')!,
  hover: true,

  render: [
    {
      name: 'opens a menu in a portal below the anchor with groups, labels, separators, arrow, and CSS variables',
      run: async (t) => {
        expect(menuOf()).toBeNull();
        await openIt(t);
        const menu = menuOf()!;
        expect(t.el.contains(menu)).toBe(false);
        expect(menu.getAttribute('aria-orientation')).toBe('vertical');
        expect(menu.getAttribute('aria-labelledby')).toBe('menu-anchor');
        expect(menu.getAttribute('data-state')).toBe('open');
        expect(menu.getAttribute('data-side')).toBe('bottom');
        expect(rect(menu).top).toBeGreaterThanOrEqual(rect(t.target).bottom);
        expect(menu.style.getPropertyValue('--primitives-menu-content-transform-origin')).toBe('var(--popper-transform-origin)');
        expect(menu.querySelector('svg')).not.toBeNull();
        expect(menu.querySelectorAll('[role="separator"]').length).toBeGreaterThanOrEqual(3);

        const groups = menu.querySelectorAll<HTMLElement>('[role="group"]');
        expect(groups.length).toBe(2);
        const editLabel = menu.querySelector<HTMLElement>('.group-label')!;
        const radioLabel = menu.querySelector<HTMLElement>('.radio-label')!;
        expect(groups[0]!.getAttribute('aria-labelledby')).toBe(editLabel.id);
        expect(groups[1]!.getAttribute('aria-labelledby')).toBe(radioLabel.id);
      },
    },
    {
      name: 'clicking an item chooses it and closes the menu; disabled items do nothing',
      run: async (t) => {
        await openIt(t);
        const paste = itemByText('Paste');
        expect(paste.getAttribute('aria-disabled')).toBe('true');
        paste.click();
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('none');
        expect(menuOf()).not.toBeNull();

        await t.user.click(itemByText('Cut'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('cut');
        expect(readOut(t.el, 'open')).toBe('false');
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'checkbox item toggles its state and indicator, and stays open when select is prevented',
      props: { keepOpen: true },
      run: async (t) => {
        await openIt(t);
        const check = itemByText('Show grid');
        expect(check.getAttribute('role')).toBe('menuitemcheckbox');
        expect(check.getAttribute('aria-checked')).toBe('false');
        expect(check.querySelector('.check-ind')).toBeNull();

        await t.user.click(check);
        await t.settle();
        expect(readOut(t.el, 'grid')).toBe('true');
        expect(check.getAttribute('aria-checked')).toBe('true');
        expect(check.getAttribute('data-state')).toBe('checked');
        expect(check.querySelector('.check-ind')).not.toBeNull();
        expect(menuOf()).not.toBeNull();
      },
    },
    {
      name: 'radio group items switch the selected value and indicator',
      props: { keepOpen: true },
      run: async (t) => {
        await openIt(t);
        const r100 = itemByText('100%');
        const r200 = itemByText('200%');
        expect(r100.getAttribute('aria-checked')).toBe('true');
        expect(r100.querySelector('.radio-ind')).not.toBeNull();
        expect(r200.getAttribute('aria-checked')).toBe('false');
        expect(r200.querySelector('.radio-ind')).toBeNull();

        await t.user.click(r200);
        await t.settle();
        expect(readOut(t.el, 'zoom')).toBe('200%');
        expect(r100.getAttribute('aria-checked')).toBe('false');
        expect(r200.getAttribute('aria-checked')).toBe('true');
        expect(r200.querySelector('.radio-ind')).not.toBeNull();
      },
    },
    {
      name: 'submenu opens on click and choosing a nested item closes the entire menu tree',
      run: async (t) => {
        await openWithSub(t);
        const sub = subMenuOf()!;
        expect(sub).not.toBeNull();
        expect(subTriggerOf().getAttribute('aria-expanded')).toBe('true');
        expect(sub.getAttribute('aria-labelledby')).toBe(subTriggerOf().id);

        await t.user.click(itemByText('Export'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('export');
        expect(readOut(t.el, 'open')).toBe('false');
        expect(readOut(t.el, 'sub-open')).toBe('false');
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'Escape closes an open submenu first and returns focus to its trigger, then closes the menu',
      run: async (t) => {
        await openWithSub(t);
        expect(menusOf().length).toBe(2);

        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(menusOf().length).toBe(1);
        expect(document.activeElement).toBe(subTriggerOf());

        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(menusOf().length).toBe(0);
      },
    },
    {
      name: 'modal isolation: hides background, installs focus guards, and locks outside pointer events',
      run: async (t) => {
        expect(guards()).toBe(0);
        await openIt(t);
        expect(guards()).toBe(2);
        expect(t.target.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(document.body.style.pointerEvents).toBe('none');

        await t.user.keyboard('{Escape}');
        await t.settle();
        expect(guards()).toBe(0);
        expect(document.body.style.pointerEvents).not.toBe('none');
      },
    },
    {
      name: 'non-modal: leaves page interactive and closes on outside click',
      props: { modal: false },
      run: async (t) => {
        await openIt(t);
        expect(t.target.closest('[aria-hidden="true"]')).toBeNull();
        expect(document.body.style.pointerEvents).not.toBe('none');

        await t.user.click(outsideOf(t.el));
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(readOut(t.el, 'open')).toBe('false');
      },
    },
    {
      name: 'disableOutsideScroll=false opts out of scroll lock even when modal',
      props: { disableOutsideScroll: false },
      run: async (t) => {
        await openIt(t);
        expect(document.documentElement.style.overflow).not.toBe('hidden');
        expect(document.body.style.overflow).not.toBe('hidden');
      },
    },
    {
      name: 'starts open when defaultOpen is true',
      props: { defaultOpen: true },
      run: async (t) => {
        await t.settle();
        expect(menuOf()).not.toBeNull();
        expect(readOut(t.el, 'open')).toBe('true');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        await openIt(t);
        expect(menuOf()!.classList.contains('custom-menu')).toBe(true);
        expect(menuOf()!.querySelector('.custom-sep')?.getAttribute('role')).toBe('separator');
        expect(itemByText('Cut').classList.contains('custom-item')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-haspopup="menu"');
      expect(html).not.toContain('role="menu"');
    },
    afterHydrate: async (t) => {
      await openIt(t);
      expect(menuOf()).not.toBeNull();
      await t.user.click(itemByText('Copy'));
      await t.settle();
      expect(readOut(t.el, 'last')).toBe('copy');
      expect(menuOf()).toBeNull();
    },
  },

  agent: {
    kind: 'menu',
    label: 'Actions',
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
    ],
    keyboard: [
      {
        name: 'Enter opens with first item focused; arrows skip disabled items, Home/End jump, Enter chooses',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(itemByText('Cut'));

          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(itemByText('Copy'));

          // ArrowDown skips disabled "Paste" and lands on "Show grid".
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(itemByText('Show grid'));

          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(subTriggerOf());

          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(itemByText('Cut'));

          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'last')).toBe('cut');
          expect(menuOf()).toBeNull();
        },
      },
      {
        name: 'typeahead matches textValue including spaces without selecting mid-search',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();

          await t.user.keyboard('copy d');
          await t.settle();
          expect(document.activeElement).toBe(itemByText('Copy'));
          expect(menuOf()).not.toBeNull();
          expect(readOut(t.el, 'last')).toBe('none');
        },
      },
      {
        name: 'ArrowRight opens submenu and focuses its first item; ArrowLeft closes it and returns focus',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();

          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(subTriggerOf());

          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(subMenuOf()).not.toBeNull();
          expect(document.activeElement).toBe(itemByText('Export'));

          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(subMenuOf()).toBeNull();
          expect(document.activeElement).toBe(subTriggerOf());
        },
      },
      {
        name: 'RTL flips submenu open/close arrows (ArrowLeft opens, ArrowRight closes)',
        props: { dir: 'rtl' },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();

          await t.user.keyboard('{End}{ArrowLeft}');
          await t.settle();
          expect(subMenuOf()).not.toBeNull();
          expect(document.activeElement).toBe(itemByText('Export'));

          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(subMenuOf()).toBeNull();
          expect(document.activeElement).toBe(subTriggerOf());
        },
      },
      {
        name: 'Tab is kept inside the open menu',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          const focused = document.activeElement;
          await t.user.tab();
          expect(menuOf()!.contains(document.activeElement)).toBe(true);
          expect(document.activeElement).toBe(focused);
        },
      },
    ],
  },
}));

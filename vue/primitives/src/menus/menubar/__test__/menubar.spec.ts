import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const triggersOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLButtonElement>('.trigger')];
const triggerOf = (el: HTMLElement, name: 'file' | 'edit' | 'view') =>
  el.querySelector<HTMLButtonElement>(`.trigger-${name}`)!;
const menusOf = () => [...document.querySelectorAll<HTMLElement>('[role="menu"]')];
const menuOf = () => menusOf()[0] ?? null;
const subMenuOf = () => menusOf()[1] ?? null;
const itemByText = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]')]
    .filter(el => !el.classList.contains('trigger'))
    .find(el => el.textContent?.includes(text))!;
const subTriggerOf = () => document.querySelector<HTMLElement>('.sub-trigger')!;
const outsideOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.outside')!;
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`[data-${attr}]`)!.textContent;
const rect = (el: Element) => el.getBoundingClientRect();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openMenu(t: SpecContext, name: 'file' | 'edit' | 'view' = 'file') {
  await t.user.click(triggerOf(t.el, name));
  await t.settle();
  await frame();
  await t.settle();
}

async function openFileWithSub(t: SpecContext) {
  await openMenu(t, 'file');
  await t.user.click(subTriggerOf());
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'menubar',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.bar')!,
  hover: true,

  render: [
    {
      name: 'renders horizontal menubar with a single roving tab stop and closed trigger ARIA attributes',
      run: (t) => {
        expect(menuOf()).toBeNull();
        expect(t.target.getAttribute('role')).toBe('menubar');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');

        const triggers = triggersOf(t.el);
        expect(triggers.map(btn => btn.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
        expect(triggers.map(btn => btn.dataset['value'])).toEqual(['file', 'edit', 'view']);

        const file = triggers[0]!;
        expect(file.getAttribute('role')).toBe('menuitem');
        expect(file.getAttribute('aria-haspopup')).toBe('menu');
        expect(file.getAttribute('aria-expanded')).toBe('false');
        expect(file.hasAttribute('aria-controls')).toBe(false);
        expect(file.getAttribute('data-state')).toBe('closed');
      },
    },
    {
      name: 'opens below the clicked trigger in a portal, links aria-controls and aria-labelledby, and exposes --primitives-menubar-* variables',
      run: async (t) => {
        const file = triggerOf(t.el, 'file');
        await openMenu(t, 'file');

        const menu = menuOf()!;
        expect(t.el.contains(menu)).toBe(false);
        expect(file.getAttribute('aria-expanded')).toBe('true');
        expect(file.getAttribute('aria-controls')).toBe(menu.id);
        expect(menu.getAttribute('aria-labelledby')).toBe(file.id);
        expect(menu.getAttribute('data-side')).toBe('bottom');
        expect(rect(menu).top).toBeGreaterThanOrEqual(rect(file).bottom);
        expect(menu.style.getPropertyValue('--primitives-menubar-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(menu.style.getPropertyValue('--primitives-menubar-content-transform-origin')).toBe('var(--popper-transform-origin)');
        expect(getComputedStyle(menu).getPropertyValue('--primitives-menubar-trigger-width').trim()).toBe(`${rect(file).width}px`);
      },
    },
    {
      name: 'hovering another trigger while one menu is open switches menus immediately',
      run: async (t) => {
        await openMenu(t, 'file');
        expect(readOut(t.el, 'active')).toBe('file');

        await t.user.hover(triggerOf(t.el, 'edit'));
        await t.settle();
        expect(readOut(t.el, 'active')).toBe('edit');
        expect(menusOf()).toHaveLength(1);
        expect(itemByText('Undo')).toBeTruthy();
      },
    },
    {
      name: 'clicking the open trigger toggles it closed; clicking outside closes without stealing focus back',
      run: async (t) => {
        const file = triggerOf(t.el, 'file');
        await openMenu(t, 'file');
        await t.user.click(file);
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(readOut(t.el, 'active')).toBe('none');

        await openMenu(t, 'file');
        const outside = outsideOf(t.el);
        await t.user.click(outside);
        await t.settle();
        expect(menuOf()).toBeNull();
        expect(document.activeElement).toBe(outside);
      },
    },
    {
      name: 'supports checkbox items, radio items, nested submenus, and closes the bar when an item is chosen',
      run: async (t) => {
        await openMenu(t, 'view');
        await t.user.click(itemByText('Show grid'));
        await t.settle();
        expect(readOut(t.el, 'grid')).toBe('true');
        expect(menuOf()).toBeNull();

        await openMenu(t, 'view');
        await t.user.click(itemByText('200%'));
        await t.settle();
        expect(readOut(t.el, 'zoom')).toBe('200%');
        expect(menuOf()).toBeNull();

        await openFileWithSub(t);
        const sub = subMenuOf()!;
        expect(sub).not.toBeNull();
        expect(sub.style.getPropertyValue('--primitives-menubar-trigger-width')).toBe('var(--popper-anchor-width)');

        await t.user.click(itemByText('Email'));
        await t.settle();
        expect(readOut(t.el, 'last')).toBe('email');
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'disabled bar or disabled trigger prevents opening and skips the disabled trigger tab stop',
      props: { disabled: true },
      run: async (t) => {
        const file = triggerOf(t.el, 'file');
        expect(file.hasAttribute('disabled')).toBe(true);
        expect(file.getAttribute('data-disabled')).toBe('');
        file.click();
        await t.settle();
        expect(menuOf()).toBeNull();
      },
    },
    {
      name: 'starts with defaultValue menu open',
      props: { defaultValue: 'edit' },
      run: async (t) => {
        await t.settle();
        expect(menuOf()).not.toBeNull();
        expect(triggerOf(t.el, 'edit').getAttribute('aria-expanded')).toBe('true');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('custom-bar')).toBe(true);
        expect(triggerOf(t.el, 'file').classList.contains('mine')).toBe(true);
        await openFileWithSub(t);
        expect(menuOf()!.classList.contains('custom-menu')).toBe(true);
        expect(subMenuOf()!.classList.contains('custom-sub')).toBe(true);
        expect(itemByText('New file').classList.contains('custom-item')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="menubar"');
      expect(html).toContain('aria-haspopup="menu"');
      expect(html).not.toContain('role="menu"');
    },
    afterHydrate: async (t) => {
      await openMenu(t, 'file');
      expect(menuOf()).not.toBeNull();
      await t.user.click(itemByText('Save'));
      await t.settle();
      expect(readOut(t.el, 'last')).toBe('save');
      expect(menuOf()).toBeNull();
    },
  },

  agent: {
    kind: 'menubar',
    label: 'Application',
    state: { value: null, open: false, actions: ['setValue', 'close', 'press'] },
    steps: [
      { action: 'setValue', args: ['Edit'], state: { value: 'edit', open: true } },
      { action: 'setValue', args: ['file'], state: { value: 'file', open: true } },
      { action: 'close', args: [], state: { value: null, open: false } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed' },
      { name: 'open menu', run: t => openMenu(t, 'file') },
      { name: 'open menu with submenu', run: openFileWithSub },
      { name: 'open view menu with checkbox and radios', run: t => openMenu(t, 'view') },
      { name: 'disabled trigger', props: { editDisabled: true } },
    ],
    keyboard: [
      {
        name: 'ArrowRight/ArrowLeft/Home/End and typeahead move focus across triggers; Enter and ArrowUp open on first/last item; Escape restores trigger focus',
        run: async (t) => {
          const file = triggerOf(t.el, 'file');
          const edit = triggerOf(t.el, 'edit');
          const view = triggerOf(t.el, 'view');

          file.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(edit);
          expect(triggersOf(t.el).map(b => b.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);

          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(view);

          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(file);

          await t.user.keyboard('v');
          expect(document.activeElement).toBe(view);

          file.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(document.activeElement).toBe(itemByText('New file'));

          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(menuOf()).toBeNull();
          expect(document.activeElement).toBe(file);

          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(document.activeElement).toBe(subTriggerOf());

          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(file);
        },
      },
      {
        name: 'cross-menu ArrowRight/ArrowLeft inside open content and submenu (LTR and RTL), without hijacking submenu open key',
        run: async (t) => {
          const file = triggerOf(t.el, 'file');
          file.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('file');

          // ArrowRight on a regular item switches to Edit menu.
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('edit');
          expect(document.activeElement).toBe(itemByText('Undo'));

          // ArrowLeft switches back to File menu.
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('file');

          // Move to Share sub-trigger: ArrowRight opens submenu instead of switching to Edit.
          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(subTriggerOf());
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('file');
          expect(subMenuOf()).not.toBeNull();
          expect(document.activeElement).toBe(itemByText('Email'));

          // Inside submenu, ArrowRight jumps directly to Edit menu!
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('edit');
          expect(subMenuOf()).toBeNull();

          await t.user.keyboard('{Escape}');
          await t.settle();
        },
      },
      {
        name: 'reverses horizontal trigger and cross-menu arrow navigation in RTL',
        props: { dir: 'rtl' },
        run: async (t) => {
          const file = triggerOf(t.el, 'file');
          const edit = triggerOf(t.el, 'edit');

          file.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(edit);

          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('edit');

          // In RTL, ArrowLeft advances to View and ArrowRight goes back to Edit.
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('view');

          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('edit');

          await t.user.keyboard('{Escape}');
          await t.settle();
        },
      },
    ],
  },
}));

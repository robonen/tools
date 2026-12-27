import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

function inputOf(el: HTMLElement): HTMLInputElement {
  return el.querySelector<HTMLInputElement>('.cb-input')!;
}

function triggerOf(el: HTMLElement): HTMLButtonElement {
  return el.querySelector<HTMLButtonElement>('.cb-trigger')!;
}

function cancelOf(el: HTMLElement): HTMLButtonElement {
  return el.querySelector<HTMLButtonElement>('.cb-cancel')!;
}

function contentOf(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('.cb-content');
}

function itemOf(value: string): HTMLElement {
  const el = document.body.querySelector<HTMLElement>(`.item-${value}`);
  if (!el)
    throw new Error(`Missing ComboboxItem .item-${value}`);
  return el;
}

function liveOf(): HTMLElement | null {
  return document.body.querySelector<HTMLElement>('[data-primitives-combobox-announce]');
}

function readOut(el: HTMLElement, attr: 'value' | 'search'): string {
  return el.querySelector(`output[data-${attr}]`)!.textContent!.trim();
}

async function openCombobox(t: SpecContext) {
  await t.user.click(triggerOf(t.el));
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'combobox',
  fixtures: {
    composable: Composable,
    component: Component,
    template: Template,
  },
  target: el => el.querySelector<HTMLElement>('.cb-input')!,
  hover: true,

  render: [
    {
      name: 'renders combobox input with SSR-accurate displayValue, zero portaled content while closed, and no dangling aria-controls',
      props: { defaultValue: 'cafe' },
      run: (t) => {
        const inp = inputOf(t.el);
        const trig = triggerOf(t.el);
        expect(inp.getAttribute('role')).toBe('combobox');
        expect(inp.getAttribute('aria-expanded')).toBe('false');
        expect(inp.getAttribute('aria-controls')).toBeNull();
        expect(trig.getAttribute('aria-controls')).toBeNull();
        expect(inp.value).toBe('Café');
        expect(contentOf()).toBeNull();
        expect(readOut(t.el, 'value')).toBe('cafe');
      },
    },
    {
      name: 'opens via trigger keeping input focused, filters accent-insensitively by unmounting non-matching items, hides empty groups, shows ComboboxEmpty, and clears via ComboboxCancel',
      props: { defaultValue: 'apple', resetModelValueOnClear: true },
      run: async (t) => {
        const inp = inputOf(t.el);
        await openCombobox(t);

        const content = contentOf()!;
        expect(content).not.toBeNull();
        expect(content.getAttribute('role')).toBe('listbox');
        expect(document.activeElement).toBe(inp);
        expect(inp.getAttribute('aria-controls')).toBe(content.id);
        expect(liveOf()!.textContent!.trim()).toBe('5 results available.');
        expect(document.head.querySelector('#primitives-combobox-viewport-style')).not.toBeNull();

        // Selected item ('apple') is checked and highlighted on open.
        const apple = itemOf('apple');
        expect(apple.getAttribute('aria-selected')).toBe('true');
        expect(apple.querySelector('.cb-ind')).not.toBeNull();
        expect(inp.getAttribute('aria-activedescendant')).toBe(apple.id);

        // Typing 'cafe' filters accent-insensitively and UNMOUNTS non-matching options from the DOM!
        await t.user.clear(inp);
        await t.user.type(inp, 'cafe');
        await t.settle();

        const mountedItems = document.body.querySelectorAll('[data-primitives-combobox-item]');
        expect(mountedItems).toHaveLength(1);
        expect(mountedItems[0]).toBe(itemOf('cafe'));
        expect(liveOf()!.textContent!.trim()).toBe('1 result available.');
        expect(document.body.querySelector<HTMLElement>('.cb-group-orchard')!.hidden).toBe(true);
        expect(document.body.querySelector('.cb-empty')).toBeNull();

        // Typing 'zzz' yields 0 matches, sets data-empty, and mounts ComboboxEmpty.
        await t.user.clear(inp);
        await t.user.type(inp, 'zzz');
        await t.settle();
        expect(document.body.querySelectorAll('[data-primitives-combobox-item]')).toHaveLength(0);
        expect(content.getAttribute('data-empty')).toBe('');
        expect(liveOf()!.textContent!.trim()).toBe('0 results available.');
        expect(document.body.querySelector('.cb-empty')).not.toBeNull();

        // Clicking ComboboxCancel clears search + modelValue (resetModelValueOnClear), restores all 5 items, and keeps popup open!
        await t.user.click(cancelOf(t.el));
        await t.settle();
        expect(contentOf()).not.toBeNull();
        expect(document.activeElement).toBe(inp);
        expect(inp.value).toBe('');
        expect(readOut(t.el, 'value')).toBe('none');
        expect(document.body.querySelectorAll('[data-primitives-combobox-item]')).toHaveLength(5);

        // Clicking Banana commits selection and closes popup in single mode.
        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(contentOf()).toBeNull();
        expect(readOut(t.el, 'value')).toBe('banana');
        expect(inp.value).toBe('Banana');
      },
    },
    {
      name: 'supports multiple selection, popper arrow & CSS size variables, repeated FormData entries, required validation, and form.reset()',
      props: { multiple: true, name: 'drinks', required: true, defaultValue: ['cafe'] },
      run: async (t) => {
        const form = t.el.querySelector<HTMLFormElement>('.cb-form')!;
        const inp = inputOf(t.el);
        expect(inp.value).toBe('Café');
        expect(new FormData(form).getAll('drinks')).toEqual(['cafe']);
        expect(form.checkValidity()).toBe(true);

        await openCombobox(t);
        const content = contentOf()!;
        expect(content.getAttribute('aria-multiselectable')).toBe('true');
        expect(content.style.getPropertyValue('--primitives-combobox-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(document.body.querySelector('.cb-arrow')).not.toBeNull();

        // Toggle second option: popup stays open, FormData emits repeated entries!
        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(contentOf()).not.toBeNull();
        expect(readOut(t.el, 'value')).toBe('cafe,banana');
        expect(inp.value).toBe('Café, Banana');
        expect(new FormData(form).getAll('drinks')).toEqual(['cafe', 'banana']);

        // Deselecting all fails native required validation without polluting FormData.
        await t.user.click(itemOf('cafe'));
        await t.user.click(itemOf('banana'));
        await t.settle();
        expect(new FormData(form).getAll('drinks')).toEqual([]);
        expect(form.checkValidity()).toBe(false);

        // form.reset() restores initial ['cafe'].
        await t.user.keyboard('{Escape}');
        await t.settle();
        form.reset();
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('cafe');
        expect(new FormData(form).getAll('drinks')).toEqual(['cafe']);
        expect(form.checkValidity()).toBe(true);
      },
    },
    {
      name: 'ignores disabled items and honors cancelable @select preventDefault',
      props: { vetoSelect: true },
      run: async (t) => {
        await openCombobox(t);

        const apricot = itemOf('apricot');
        expect(apricot.getAttribute('aria-disabled')).toBe('true');
        apricot.click();
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('none');

        // Vetoed select keeps popup open and leaves value unchanged.
        await t.user.click(itemOf('chai'));
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('none');
        expect(contentOf()).not.toBeNull();
      },
    },
    {
      name: 'preserves custom classes across all parts in as="template" mode',
      usages: ['template'],
      props: { defaultValue: 'cafe' },
      run: async (t) => {
        await openCombobox(t);
        expect(t.el.querySelector('.cb-anchor')!.classList.contains('custom-anchor')).toBe(true);
        expect(inputOf(t.el).classList.contains('custom-input')).toBe(true);
        expect(cancelOf(t.el).classList.contains('custom-cancel')).toBe(true);
        expect(triggerOf(t.el).classList.contains('custom-trigger')).toBe(true);
        expect(contentOf()!.classList.contains('custom-content')).toBe(true);
        expect(document.body.querySelector('.cb-viewport')!.classList.contains('custom-viewport')).toBe(true);
        expect(document.body.querySelector('.cb-group-drinks')!.classList.contains('custom-group')).toBe(true);
        expect(document.body.querySelector('.cb-label-drinks')!.classList.contains('custom-label')).toBe(true);
        expect(itemOf('cafe').classList.contains('custom-item')).toBe(true);
        expect(itemOf('cafe').querySelector('.cb-ind')!.classList.contains('custom-ind')).toBe(true);
        expect(document.body.querySelector('.cb-sep')!.classList.contains('custom-sep')).toBe(true);
        expect(document.body.querySelector('.cb-arrow')!.classList.contains('custom-arrow')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="combobox"');
      // Closed popup renders nothing on the server!
      expect(html).not.toContain('role="listbox"');
    },
    afterHydrate: async (t) => {
      await openCombobox(t);
      await t.user.click(itemOf('apple'));
      await t.settle();
      expect(readOut(t.el, 'value')).toBe('apple');
    },
  },

  agent: {
    kind: 'combobox',
    label: 'Beverage',
    state: {
      value: null,
      open: false,
      searchTerm: '',
      actions: ['setOpen', 'setValue', 'setSearch', 'clear', 'press'],
    },
    steps: [
      { action: 'setValue', args: ['Chai'], state: { value: 'chai', open: false } },
      { action: 'setSearch', args: ['ban'], state: { value: 'chai', open: true, searchTerm: 'ban' } },
      { action: 'clear', args: [], state: { value: 'chai', open: true, searchTerm: '' } },
      { action: 'setOpen', args: [false], state: { value: 'chai', open: false, searchTerm: '' } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed empty' },
      { name: 'closed with committed value', props: { defaultValue: 'cafe' } },
      { name: 'open unfiltered with groups and arrow', props: { defaultValue: 'cafe' }, run: openCombobox },
      {
        name: 'open empty state with zero matches',
        run: async (t) => {
          const inp = inputOf(t.el);
          await t.user.click(inp);
          await t.user.type(inp, 'zzz');
          await t.settle();
        },
      },
      { name: 'multiple and disabled', props: { multiple: true, disabled: true, defaultValue: ['apple'] } },
    ],
    keyboard: [
      {
        name: 'keeps Home/End for text editing while closed, opens on ArrowDown, skips disabled options, navigates Home/End, and commits on Enter',
        run: async (t) => {
          const inp = inputOf(t.el);
          inp.focus();

          // Home/End/PageDown do NOT open a closed text input.
          await t.user.keyboard('{Home}{End}{PageDown}');
          await t.settle();
          expect(contentOf()).toBeNull();

          // ArrowDown opens and highlights first item ('cafe').
          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          expect(contentOf()).not.toBeNull();
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('cafe').id);

          // ArrowDown -> chai -> apple -> skips disabled apricot -> banana!
          await t.user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
          await t.settle();
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('banana').id);

          // Home jumps back to cafe; End jumps to banana; Enter selects banana and closes!
          await t.user.keyboard('{Home}');
          await t.settle();
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('cafe').id);

          await t.user.keyboard('{End}');
          await t.settle();
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('banana').id);

          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'value')).toBe('banana');
          expect(contentOf()).toBeNull();
          expect(inp.value).toBe('Banana');
        },
      },
      {
        name: 'supports RTL dir="rtl" and loop=false boundary clamping',
        props: { dir: 'rtl', loop: false, defaultValue: 'cafe' },
        run: async (t) => {
          const inp = inputOf(t.el);
          await openCombobox(t);
          expect(contentOf()!.getAttribute('dir')).toBe('rtl');
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('cafe').id);

          // With loop=false, ArrowUp at the first option stays clamped at 'cafe'.
          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(inp.getAttribute('aria-activedescendant')).toBe(itemOf('cafe').id);
        },
      },
    ],
  },
}));

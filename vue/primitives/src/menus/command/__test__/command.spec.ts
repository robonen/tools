import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const inputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('.cmd-input')!;
const cancelOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.cmd-cancel')!;
const listOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.cmd-list')!;
const formOf = (el: HTMLElement) => el.querySelector<HTMLFormElement>('.cmd-form')!;
const statusOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="status"]')!;
const dashboardOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.item-dashboard')!;
const settingsOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.item-settings')!;
const newFileOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.item-new-file')!;
const archiveOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.item-archive')!;
const navGroupOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.group-nav')!;
const actGroupOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.group-actions')!;
const emptyOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.cmd-empty');
const sepOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.cmd-sep');
const loadingOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.cmd-loading');
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`output[data-${attr}]`)!.textContent;

async function filterToEmpty(t: SpecContext) {
  await t.user.fill(inputOf(t.el), 'zzzz');
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'command',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.cmd-root')!,
  hover: true,

  render: [
    {
      name: 'wires combobox input, listbox, groups, polite live count, and separates aria-selected from data-highlighted',
      run: async (t) => {
        await t.settle();
        const input = inputOf(t.el);
        const list = listOf(t.el);
        const dash = dashboardOf(t.el);

        expect(t.target.getAttribute('role')).toBe('group');
        expect(t.target.getAttribute('aria-label')).toBe('Commands');
        expect(input.getAttribute('role')).toBe('combobox');
        expect(input.getAttribute('aria-controls')).toBe(list.id);
        expect(input.getAttribute('aria-activedescendant')).toBe(dash.id);
        expect(list.getAttribute('role')).toBe('listbox');
        expect(list.style.getPropertyValue('--primitives-command-list-height')).not.toBe('');

        // First option is highlighted, NOT aria-selected!
        expect(dash.hasAttribute('data-highlighted')).toBe(true);
        expect(dash.getAttribute('aria-selected')).toBe('false');
        expect(dash.querySelector('.cmd-ind')).toBeNull();
        expect(statusOf(t.el).textContent).toBe('4 results available.');

        // Clicking Settings commits it, sets aria-selected="true", and mounts CommandItemIndicator.
        await t.user.click(settingsOf(t.el));
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('settings');
        expect(readOut(t.el, 'ran')).toBe('settings');
        expect(settingsOf(t.el).getAttribute('aria-selected')).toBe('true');
        expect(settingsOf(t.el).querySelector('.cmd-ind')).not.toBeNull();
        expect(dash.getAttribute('aria-selected')).toBe('false');
      },
    },
    {
      name: 'filters by textValue and keywords, hides empty groups and separator, shows empty state, and clears via CommandCancel',
      run: async (t) => {
        const input = inputOf(t.el);
        expect(sepOf(t.el)).not.toBeNull();
        expect(emptyOf(t.el)).toBeNull();

        // Filter by keyword 'preferences' -> matches only Open Settings in Navigation group; Actions group hides.
        await t.user.fill(input, 'preferences');
        await t.settle();
        expect(settingsOf(t.el).hidden).toBe(false);
        expect(dashboardOf(t.el).hidden).toBe(true);
        expect(navGroupOf(t.el).hidden).toBe(false);
        expect(actGroupOf(t.el).hidden).toBe(true);
        expect(sepOf(t.el)).toBeNull();
        expect(statusOf(t.el).textContent).toBe('1 result available.');
        expect(input.getAttribute('aria-activedescendant')).toBe(settingsOf(t.el).id);

        // Filter to zero matches -> shows CommandEmpty.
        await t.user.fill(input, 'zzzz');
        await t.settle();
        expect(emptyOf(t.el)).not.toBeNull();
        expect(statusOf(t.el).textContent).toBe('0 results available.');

        // CommandCancel clears search and refocuses input.
        await t.user.click(cancelOf(t.el));
        await t.settle();
        expect(input.value).toBe('');
        expect(document.activeElement).toBe(input);
        expect(emptyOf(t.el)).toBeNull();
        expect(sepOf(t.el)).not.toBeNull();
        expect(statusOf(t.el).textContent).toBe('4 results available.');
      },
    },
    {
      name: 'supports multiple selection, form submission, required validation, and form.reset()',
      props: { multiple: true, name: 'cmd', required: true, defaultValue: ['dashboard'] },
      run: async (t) => {
        const form = formOf(t.el);
        await t.settle();
        expect(new FormData(form).getAll('cmd')).toEqual(['dashboard']);
        expect(form.checkValidity()).toBe(true);

        await t.user.click(newFileOf(t.el));
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('dashboard,new-file');
        expect(new FormData(form).getAll('cmd')).toEqual(['dashboard', 'new-file']);

        // Deselect both -> required validation fails.
        await t.user.click(dashboardOf(t.el));
        await t.user.click(newFileOf(t.el));
        await t.settle();
        expect(new FormData(form).getAll('cmd')).toEqual([]);
        expect(form.checkValidity()).toBe(false);

        // form.reset() restores initial defaultValue!
        form.reset();
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('dashboard');
        expect(new FormData(form).getAll('cmd')).toEqual(['dashboard']);
      },
    },
    {
      name: 'respects disabled items, vetoable @select, defaultSearchTerm, and loading progressbar',
      props: { defaultSearchTerm: 'archive', loading: true, vetoSelect: true },
      run: async (t) => {
        await t.settle();
        expect(loadingOf(t.el)!.getAttribute('role')).toBe('progressbar');
        expect(loadingOf(t.el)!.getAttribute('aria-valuenow')).toBe('45');

        // Disabled item is matched by filter count (1 result) but cannot be clicked.
        archiveOf(t.el).click();
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('none');

        // Clear filter and click enabled item while vetoSelect=true -> selection canceled.
        await t.user.click(cancelOf(t.el));
        await t.settle();
        await t.user.click(dashboardOf(t.el));
        await t.settle();
        expect(readOut(t.el, 'value')).toBe('none');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      props: { defaultValue: 'dashboard', loading: true },
      run: async (t) => {
        await t.settle();
        expect(t.target.classList.contains('custom-root')).toBe(true);
        expect(inputOf(t.el).classList.contains('custom-input')).toBe(true);
        expect(cancelOf(t.el).classList.contains('custom-cancel')).toBe(true);
        expect(listOf(t.el).classList.contains('custom-list')).toBe(true);
        expect(loadingOf(t.el)!.classList.contains('custom-loading')).toBe(true);
        expect(navGroupOf(t.el).classList.contains('custom-group')).toBe(true);
        expect(t.el.querySelector('.group-nav-label')!.classList.contains('custom-group-label')).toBe(true);
        expect(dashboardOf(t.el).classList.contains('custom-item')).toBe(true);
        expect(dashboardOf(t.el).querySelector('.cmd-ind')!.classList.contains('custom-ind')).toBe(true);
        expect(sepOf(t.el)!.classList.contains('custom-sep')).toBe(true);

        await filterToEmpty(t);
        expect(emptyOf(t.el)!.classList.contains('custom-empty')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="combobox"');
      expect(html).toContain('role="listbox"');
      expect(html).toContain('role="option"');
    },
    afterHydrate: async (t) => {
      await t.user.click(newFileOf(t.el));
      await t.settle();
      expect(readOut(t.el, 'value')).toBe('new-file');
    },
  },

  agent: {
    kind: 'command',
    label: 'Commands',
    state: {
      value: null,
      searchTerm: '',
      filteredCount: 4,
      buttons: ['Clear search'],
      actions: ['setValue', 'setSearch', 'clear', 'press'],
    },
    steps: [
      { action: 'setSearch', args: ['settings'], state: { searchTerm: 'settings', filteredCount: 1 } },
      { action: 'setValue', args: ['Open Settings'], state: { value: 'settings' } },
      { action: 'clear', args: [true], state: { value: null, searchTerm: '', filteredCount: 4 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default with groups and separator' },
      { name: 'committed selection with indicator', props: { defaultValue: 'settings' } },
      { name: 'filtered empty state', run: filterToEmpty },
      { name: 'async loading empty state', props: { defaultSearchTerm: 'zzzz', loading: true } },
      { name: 'multiple selection and disabled palette', props: { multiple: true, disabled: true, defaultValue: ['dashboard'] } },
    ],
    keyboard: [
      {
        name: 'ArrowDown/Up, Home/End, PageUp/PageDown skip disabled options and Enter commits without moving focus',
        run: async (t) => {
          await t.settle();
          const input = inputOf(t.el);
          input.focus();

          expect(dashboardOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{ArrowDown}');
          expect(settingsOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          // Next ArrowDown moves to Create New File; another ArrowDown clamps because Archive is disabled and loop=false.
          await t.user.keyboard('{ArrowDown}');
          expect(newFileOf(t.el).hasAttribute('data-highlighted')).toBe(true);
          await t.user.keyboard('{ArrowDown}');
          expect(newFileOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{PageUp}');
          expect(dashboardOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{PageDown}');
          expect(newFileOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{Home}');
          expect(dashboardOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{End}');
          expect(newFileOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'value')).toBe('new-file');
          expect(readOut(t.el, 'ran')).toBe('new-file');
          expect(document.activeElement).toBe(input);
        },
      },
      {
        name: 'wraps at ends when loop=true and reflects RTL dir on root',
        props: { loop: true, dir: 'rtl' },
        run: async (t) => {
          await t.settle();
          expect(t.target.getAttribute('dir')).toBe('rtl');
          const input = inputOf(t.el);
          input.focus();

          // ArrowUp from first enabled item wraps to last enabled item ('new-file', skipping disabled 'archive').
          await t.user.keyboard('{ArrowUp}');
          expect(newFileOf(t.el).hasAttribute('data-highlighted')).toBe(true);

          await t.user.keyboard('{ArrowDown}');
          expect(dashboardOf(t.el).hasAttribute('data-highlighted')).toBe(true);
        },
      },
    ],
  },
}));

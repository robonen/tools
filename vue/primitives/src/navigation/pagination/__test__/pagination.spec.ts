import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const navOf = (el: HTMLElement) => el.querySelector<HTMLElement>('nav')!;
const pageOutputOf = (el: HTMLElement) => el.querySelector('[data-page]')!.textContent!.trim();
const pageButtonsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLButtonElement>('[data-type="page"]')];
const ellipsesOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-type="ellipsis"]')];
const firstOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="First Page"]')!;
const prevOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="Previous Page"]')!;
const nextOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="Next Page"]')!;
const lastOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[aria-label="Last Page"]')!;

runComponentSpec(defineComponentSpec({
  name: 'pagination',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: navOf,

  render: [
    {
      name: 'renders landmark, active aria-current="page", disabled First/Prev on page 1, and navigates via page, Next, Prev, Last, and First buttons',
      run: async (t) => {
        expect(t.target.tagName).toBe('NAV');
        expect(t.target.getAttribute('aria-label')).toBe('Results pagination');
        expect(pageOutputOf(t.el)).toBe('1/10');
        expect(firstOf(t.el).disabled).toBe(true);
        expect(prevOf(t.el).disabled).toBe(true);
        expect(firstOf(t.el).hasAttribute('aria-disabled')).toBe(false);
        expect(nextOf(t.el).disabled).toBe(false);
        expect(lastOf(t.el).disabled).toBe(false);

        const active = t.el.querySelector('[aria-current="page"]')!;
        expect(active.textContent!.trim()).toBe('1');
        expect(active.getAttribute('data-selected')).toBe('true');

        const page3 = pageButtonsOf(t.el).find(btn => btn.textContent!.trim() === '3')!;
        await t.user.click(page3);
        await t.settle();
        expect(pageOutputOf(t.el)).toBe('3/10');
        expect(firstOf(t.el).disabled).toBe(false);

        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(pageOutputOf(t.el)).toBe('4/10');
        expect(ellipsesOf(t.el)).toHaveLength(2);

        await t.user.click(lastOf(t.el));
        await t.settle();
        expect(pageOutputOf(t.el)).toBe('10/10');
        expect(nextOf(t.el).disabled).toBe(true);
        expect(lastOf(t.el).disabled).toBe(true);

        await t.user.click(prevOf(t.el));
        await t.settle();
        expect(pageOutputOf(t.el)).toBe('9/10');

        await t.user.click(firstOf(t.el));
        await t.settle();
        expect(pageOutputOf(t.el)).toBe('1/10');
      },
    },
    {
      name: 'renders constant-width showEdges window with first and last page buttons pinned across boundary and middle pages',
      props: { total: 100, pageSize: 10, siblingCount: 1, showEdges: true, defaultPage: 1 },
      run: async (t) => {
        expect(pageButtonsOf(t.el).map(btn => btn.textContent!.trim())).toEqual(['1', '2', '3', '4', '5', '10']);
        expect(ellipsesOf(t.el)).toHaveLength(1);

        const page5 = pageButtonsOf(t.el).find(btn => btn.textContent!.trim() === '5')!;
        await t.user.click(page5);
        await t.settle();
        expect(pageButtonsOf(t.el).map(btn => btn.textContent!.trim())).toEqual(['1', '4', '5', '6', '10']);
        expect(ellipsesOf(t.el)).toHaveLength(2);
      },
    },
    {
      name: 'handles empty collection (total: 0) with page 1 selected and all four boundary controls disabled',
      props: { total: 0 },
      run: (t) => {
        expect(pageOutputOf(t.el)).toBe('1/1');
        expect(pageButtonsOf(t.el)).toHaveLength(1);
        expect(pageButtonsOf(t.el)[0]!.getAttribute('aria-current')).toBe('page');
        expect(firstOf(t.el).disabled).toBe(true);
        expect(prevOf(t.el).disabled).toBe(true);
        expect(nextOf(t.el).disabled).toBe(true);
        expect(lastOf(t.el).disabled).toBe(true);
      },
    },
    {
      name: 'omits aria-label when label is null and blocks clicks when globally disabled',
      props: { defaultPage: 5, disabled: true, label: null },
      run: (t) => {
        expect(t.target.hasAttribute('aria-label')).toBe(false);
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
        expect(firstOf(t.el).disabled).toBe(true);
        expect(prevOf(t.el).disabled).toBe(true);
        expect(nextOf(t.el).disabled).toBe(true);
        expect(lastOf(t.el).disabled).toBe(true);
        expect(pageButtonsOf(t.el).every(btn => btn.disabled && btn.hasAttribute('data-disabled'))).toBe(true);
      },
    },
    {
      name: 'preserves custom classes across all 8 shells in as="template" mode',
      usages: ['template'],
      props: { defaultPage: 5, showEdges: true },
      run: (t) => {
        for (const cls of [
          'custom-root',
          'custom-list',
          'custom-first',
          'custom-prev',
          'custom-item',
          'custom-ellipsis',
          'custom-next',
          'custom-last',
        ]) {
          expect(t.el.querySelector(`.${cls}`), `missing .${cls}`).not.toBeNull();
        }
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-label="Results pagination"');
      expect(html).toContain('aria-current="page"');
      expect(html).toContain('data-type="page"');
    },
    afterHydrate: async (t) => {
      await t.user.click(nextOf(t.el));
      await t.settle();
      expect(pageOutputOf(t.el)).toBe('2/10');
    },
  },

  agent: {
    kind: 'pagination',
    label: 'Results pagination',
    state: {
      page: 1,
      pageCount: 10,
      total: 100,
      actions: ['setPage', 'first', 'prev', 'next', 'last', 'press'],
    },
    steps: [
      { action: 'setPage', args: [4], state: { page: 4 } },
      { action: 'next', args: [], state: { page: 5 } },
      { action: 'last', args: [], state: { page: 10 } },
      { action: 'prev', args: [], state: { page: 9 } },
      { action: 'first', args: [], state: { page: 1 } },
    ],
  },

  a11y: {
    states: [
      { name: 'first page' },
      { name: 'middle page with showEdges', props: { defaultPage: 5, showEdges: true } },
      { name: 'last page', props: { defaultPage: 10 } },
      { name: 'empty total=0', props: { total: 0 } },
      { name: 'disabled', props: { defaultPage: 5, disabled: true } },
    ],
    keyboard: [
      {
        name: 'tabs across enabled page buttons and activates via Enter and Space',
        run: async (t) => {
          const page2 = pageButtonsOf(t.el).find(btn => btn.textContent!.trim() === '2')!;
          page2.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(pageOutputOf(t.el)).toBe('2/10');

          nextOf(t.el).focus();
          await t.user.keyboard(' ');
          await t.settle();
          expect(pageOutputOf(t.el)).toBe('3/10');
        },
      },
    ],
  },
}));

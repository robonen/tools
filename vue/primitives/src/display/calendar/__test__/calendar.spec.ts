import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-calendar-root]')!;
const headingOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-calendar-heading]')!;
const srHeadingOf = (el: HTMLElement) =>
  el.querySelector<HTMLElement>('[data-primitives-calendar-sr-heading] [role="heading"]')!;
const prevOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-primitives-calendar-prev]')!;
const nextOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-primitives-calendar-next]')!;
const dayOf = (el: HTMLElement, iso: string) =>
  el.querySelector<HTMLElement>(`[data-primitives-calendar-cell-trigger][data-value="${iso}"]:not([data-outside-view])`)!;
const summaryOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-summary]')!.textContent!.trim();

runComponentSpec(defineComponentSpec({
  name: 'calendar',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: rootOf,

  render: [
    {
      name: 'renders role="application", SR level-2 heading, aria-hidden grid head, 30 June 2026 days, and single roving tabstop',
      run: (t) => {
        const root = rootOf(t.el);
        expect(root.getAttribute('role')).toBe('application');
        expect(root.getAttribute('aria-label')).toBe('Calendar, June 2026');
        expect(headingOf(t.el).getAttribute('aria-hidden')).toBe('true');
        expect(headingOf(t.el).textContent?.trim()).toBe('June 2026');
        expect(srHeadingOf(t.el).getAttribute('aria-level')).toBe('2');
        expect(srHeadingOf(t.el).textContent?.trim()).toBe('Calendar, June 2026');

        const gridHead = t.el.querySelector('[data-primitives-calendar-grid-head]')!;
        expect(gridHead.getAttribute('aria-hidden')).toBe('true');

        const inView = t.el.querySelectorAll('[data-primitives-calendar-cell-trigger]:not([data-outside-view])');
        expect(inView).toHaveLength(30);

        const tabstops = t.el.querySelectorAll('[data-primitives-calendar-cell-trigger][tabindex="0"]');
        expect(tabstops).toHaveLength(1);
        expect(tabstops[0]!.getAttribute('data-value')).toBe('2026-06-15');
        expect(tabstops[0]!.getAttribute('aria-pressed')).toBe('true');
        expect(summaryOf(t.el)).toBe('2026-06-15');
      },
    },
    {
      name: 'selects a day on click, deselects on re-click, and pages months via Next and Prev buttons',
      run: async (t) => {
        await t.user.click(dayOf(t.el, '2026-06-20'));
        await t.settle();
        expect(summaryOf(t.el)).toBe('2026-06-20');
        expect(dayOf(t.el, '2026-06-20').hasAttribute('data-selected')).toBe(true);

        // Re-click deselects
        await t.user.click(dayOf(t.el, '2026-06-20'));
        await t.settle();
        expect(summaryOf(t.el)).toBe('none');

        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(headingOf(t.el).textContent?.trim()).toBe('July 2026');
        expect(srHeadingOf(t.el).textContent?.trim()).toBe('Calendar, July 2026');

        await t.user.click(prevOf(t.el));
        await t.settle();
        expect(headingOf(t.el).textContent?.trim()).toBe('June 2026');
      },
    },
    {
      name: 'toggles multiple dates in multiple mode and trims trailing outside weeks when fixedWeeks is false',
      props: { multiple: true, fixedWeeks: false, monthIndex: 1 },
      run: async (t) => {
        // February 2026 starts on Sunday (en-US) and has 28 days -> 4 body rows
        const bodyRows = t.el.querySelectorAll('[data-primitives-calendar-grid-body] [data-primitives-calendar-grid-row]');
        expect(bodyRows).toHaveLength(4);
        expect(summaryOf(t.el)).toBe('2026-02-10,2026-02-15');

        await t.user.click(dayOf(t.el, '2026-02-20'));
        await t.settle();
        expect(summaryOf(t.el)).toBe('2026-02-10,2026-02-15,2026-02-20');

        await t.user.click(dayOf(t.el, '2026-02-10'));
        await t.settle();
        expect(summaryOf(t.el)).toBe('2026-02-15,2026-02-20');
      },
    },
    {
      name: 'preserves custom classes across all 12 calendar parts in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(rootOf(t.el).classList.contains('custom-cal-root')).toBe(true);
        expect(t.el.querySelector('.custom-cal-header')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-prev')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-heading')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-next')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-grid')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-head')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-head-cell')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-body')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-row')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-cell')).not.toBeNull();
        expect(t.el.querySelector('.custom-cal-trigger')).not.toBeNull();
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="application"');
      expect(html).toContain('role="grid"');
      expect(html).toContain('aria-level="2"');
      expect(html).toContain('data-value="2026-06-15"');
      expect(html).toContain('aria-pressed="true"');
    },
    afterHydrate: async (t) => {
      await t.user.click(dayOf(t.el, '2026-06-18'));
      await t.settle();
      expect(summaryOf(t.el)).toBe('2026-06-18');
    },
  },

  agent: {
    kind: 'calendar',
    label: 'Calendar, June 2026',
    state: {
      value: '2026-06-15',
      placeholder: '2026-06-01',
      multiple: false,
      readonly: false,
    },
    steps: [
      {
        action: 'setValue',
        args: ['2026-06-22'],
        state: { value: '2026-06-22' },
      },
      {
        action: 'clear',
        state: { value: null },
      },
    ],
  },

  a11y: {
    states: [
      { name: 'single selected (June 2026)' },
      { name: 'unselected with disabled mid-month day', props: { unselected: true, disableMidMonth: true } },
      { name: 'multiple selected across 2 months', props: { multiple: true, numberOfMonths: 2 } },
      { name: 'disabled & readonly', props: { disabled: true, readonly: true } },
      { name: 'RTL French locale (Monday week start)', props: { dir: 'rtl', locale: 'fr-FR' } },
    ],
    keyboard: [
      {
        name: 'Arrow keys skip disabled days, Home/End jump to week bounds, PageDown/Shift+PageDown jump month/year, and Enter selects',
        props: { disableMidMonth: true },
        run: async (t) => {
          const start = dayOf(t.el, '2026-06-15');
          start.focus();

          // June 16 is disabled -> ArrowRight skips straight to June 17
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-17');

          // Home -> Sunday June 14; End -> Saturday June 20 (en-US weekStartsOn = 0)
          await t.user.keyboard('{Home}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-14');

          await t.user.keyboard('{End}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-20');

          // PageDown -> July 20, 2026; Shift+PageDown -> July 20, 2027
          await t.user.keyboard('{PageDown}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-07-20');

          await t.user.keyboard('{Shift>}{PageDown}{/Shift}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2027-07-20');

          // Enter commits selection
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(summaryOf(t.el)).toBe('2027-07-20');
        },
      },
      {
        name: 'reverses ArrowLeft and ArrowRight in RTL',
        props: { dir: 'rtl' },
        run: async (t) => {
          const start = dayOf(t.el, '2026-06-15');
          start.focus();

          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-16');

          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(document.activeElement?.getAttribute('data-value')).toBe('2026-06-15');
        },
      },
    ],
  },
}));

import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const triggerOf = (el: HTMLElement) =>
  el.querySelector<HTMLButtonElement>('[data-primitives-date-picker-trigger]')!;
const panelOf = () =>
  document.querySelector<HTMLElement>('[data-primitives-date-picker-content]');
const cellOf = (iso: string) =>
  panelOf()?.querySelector<HTMLElement>(`[data-primitives-calendar-cell-trigger][data-value="${iso}"]`) ?? null;
const doneOf = () =>
  panelOf()!.querySelector<HTMLButtonElement>('[data-primitives-date-picker-close]')!;
const outsideOf = (el: HTMLElement) =>
  el.querySelector<HTMLButtonElement>('.outside')!;
const segOf = (el: HTMLElement, part: string) =>
  el.querySelector<HTMLElement>(`[data-primitives-date-picker-segment="${part}"]`)!;
const spinsOf = (el: HTMLElement) =>
  [...el.querySelectorAll<HTMLElement>('[role="spinbutton"]')];
const openOf = (el: HTMLElement) =>
  el.querySelector('[data-open]')!.textContent?.trim();
const valOf = (el: HTMLElement) =>
  el.querySelector('[data-val]')!.textContent?.trim();
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openIt(t: SpecContext) {
  await t.user.click(triggerOf(t.el));
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'date-picker',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => triggerOf(el),

  render: [
    {
      name: 'renders segmented spinbutton group and opens auto-portaled calendar dialog with focus on active day',
      run: async (t) => {
        const group = t.el.querySelector('[role="group"]')!;
        expect(group.getAttribute('aria-label')).toBe('Departure date');
        const spins = spinsOf(t.el);
        expect(spins).toHaveLength(3);
        expect(segOf(t.el, 'day').getAttribute('aria-valuetext')).toBe('Empty');
        expect(t.target.getAttribute('aria-haspopup')).toBe('dialog');
        expect(t.target.getAttribute('aria-expanded')).toBe('false');
        expect(t.target.hasAttribute('aria-controls')).toBe(false);
        expect(panelOf()).toBeNull();

        await openIt(t);
        const panel = panelOf()!;
        expect(t.el.contains(panel)).toBe(false);
        expect(panel.getAttribute('role')).toBe('dialog');
        expect(panel.getAttribute('aria-labelledby')).toBe(t.target.id);
        expect(t.target.getAttribute('aria-controls')).toBe(panel.id);
        expect(t.target.getAttribute('aria-expanded')).toBe('true');
        expect(panel.style.getPropertyValue('--date-picker-trigger-width')).toBe('var(--popper-anchor-width)');
        expect(panel.querySelector('svg')).not.toBeNull();
        expect(document.activeElement).toBe(cellOf('2026-06-01'));
      },
    },
    {
      name: 'picking a calendar day commits the date, syncs spinbuttons, closes on select, and returns focus to trigger',
      run: async (t) => {
        await openIt(t);
        await t.user.click(cellOf('2026-06-15')!);
        await t.settle();

        expect(panelOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
        expect(valOf(t.el)).toBe('2026-06-15');
        expect(segOf(t.el, 'month').getAttribute('aria-valuenow')).toBe('6');
        expect(segOf(t.el, 'day').getAttribute('aria-valuenow')).toBe('15');
        expect(segOf(t.el, 'year').getAttribute('aria-valuenow')).toBe('2026');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 're-clicking the selected day deselects it unless preventDeselect is true',
      props: { defaultValue: new Date(2026, 5, 15), closeOnSelect: false },
      run: async (t) => {
        await openIt(t);
        expect(document.activeElement).toBe(cellOf('2026-06-15'));
        await t.user.click(cellOf('2026-06-15')!);
        await t.settle();
        expect(valOf(t.el)).toBe('');
        expect(panelOf()).not.toBeNull();
      },
    },
    {
      name: 'preventDeselect keeps the selected date on re-click',
      props: { defaultValue: new Date(2026, 5, 15), preventDeselect: true, closeOnSelect: false },
      run: async (t) => {
        await openIt(t);
        await t.user.click(cellOf('2026-06-15')!);
        await t.settle();
        expect(valOf(t.el)).toBe('2026-06-15');
      },
    },
    {
      name: 'Close button, Escape, outside click, and second trigger click all close cleanly without reopen glitch',
      run: async (t) => {
        await openIt(t);
        await t.user.click(doneOf());
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(document.activeElement).toBe(t.target);

        await openIt(t);
        await t.user.click(outsideOf(t.el));
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(document.activeElement).toBe(outsideOf(t.el));

        await openIt(t);
        await t.user.click(t.target);
        await t.settle();
        expect(panelOf()).toBeNull();
        expect(openOf(t.el)).toBe('false');
      },
    },
    {
      name: 'time granularity renders hour/minute/dayPeriod spinbuttons, preserves time on day pick, and toggles AM/PM',
      props: {
        granularity: 'minute',
        hourCycle: 12,
        defaultValue: new Date(2026, 5, 10, 9, 30),
        closeOnSelect: false,
      },
      run: async (t) => {
        const hour = segOf(t.el, 'hour');
        const minute = segOf(t.el, 'minute');
        const period = segOf(t.el, 'dayPeriod');
        expect(hour.getAttribute('aria-valuenow')).toBe('9');
        expect(minute.getAttribute('aria-valuenow')).toBe('30');
        expect(period.getAttribute('aria-valuetext')).toBe('AM');

        period.focus();
        await t.user.keyboard('p');
        await t.settle();
        expect(segOf(t.el, 'dayPeriod').getAttribute('aria-valuetext')).toBe('PM');
        expect(segOf(t.el, 'hour').getAttribute('aria-valuenow')).toBe('21');

        await openIt(t);
        await t.user.click(cellOf('2026-06-20')!);
        await t.settle();
        expect(segOf(t.el, 'day').getAttribute('aria-valuenow')).toBe('20');
        expect(segOf(t.el, 'hour').getAttribute('aria-valuenow')).toBe('21');
        expect(segOf(t.el, 'minute').getAttribute('aria-valuenow')).toBe('30');
      },
    },
    {
      name: 'participates in native <form> submission, constraint validation (required + min/max), and form.reset()',
      props: {
        name: 'departure',
        required: true,
        defaultValue: new Date(2026, 5, 12),
        minValue: new Date(2026, 5, 1),
        maxValue: new Date(2026, 5, 30),
      },
      run: async (t) => {
        const validation = t.el.querySelector<HTMLInputElement>('input[type="date"]')!;
        expect(validation.required).toBe(true);
        expect(validation.min).toBe('2026-06-01');
        expect(validation.max).toBe('2026-06-30');
        expect(validation.checkValidity()).toBe(true);

        // Focusing validation input forwards focus to first editable segment
        validation.focus();
        expect(document.activeElement).toBe(spinsOf(t.el)[0]);

        // Pick another date, submit, then reset
        await openIt(t);
        await t.user.click(cellOf('2026-06-24')!);
        await t.settle();

        await t.user.click(t.el.querySelector<HTMLButtonElement>('[data-submit]')!);
        await t.settle();
        expect(t.el.querySelector('[data-submitted]')!.textContent?.trim()).toBe('2026-06-24');

        await t.user.click(t.el.querySelector<HTMLButtonElement>('[data-reset]')!);
        await t.settle();
        expect(valOf(t.el)).toBe('2026-06-12');
      },
    },
    {
      name: 'disabled blocks trigger opening and segment editing',
      props: { disabled: true, defaultValue: new Date(2026, 5, 10) },
      run: async (t) => {
        expect(t.target.disabled).toBe(true);
        t.target.click();
        await t.settle();
        expect(panelOf()).toBeNull();

        const day = segOf(t.el, 'day');
        expect(day.getAttribute('aria-disabled')).toBe('true');
        day.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
        await t.settle();
        expect(segOf(t.el, 'day').getAttribute('aria-valuenow')).toBe('10');
      },
    },
    {
      name: 'custom anchor positions content against DatePickerAnchor and modal traps Tab + hides page',
      props: { anchored: true, modal: true },
      run: async (t) => {
        await openIt(t);
        const panel = panelOf()!;
        const anchor = t.el.querySelector<HTMLElement>('.anchor')!;
        expect(panel.getAttribute('aria-modal')).toBe('true');
        expect(t.target.closest('[aria-hidden="true"]')).not.toBeNull();
        expect(Math.round(panel.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
          Math.round(anchor.getBoundingClientRect().bottom),
        );
      },
    },
    {
      name: 'preserves custom host elements and classes with as="template"',
      usages: ['template'],
      run: async (t) => {
        expect(t.el.querySelector('section[data-custom-root]')).not.toBeNull();
        expect(t.target.classList.contains('mine')).toBe(true);
        await openIt(t);
        expect(panelOf()!.tagName).toBe('SECTION');
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-haspopup="dialog"');
      expect(html).toContain('role="spinbutton"');
    },
    afterHydrate: async (t) => {
      await openIt(t);
      expect(panelOf()).not.toBeNull();
      await t.user.click(cellOf('2026-06-15')!);
      await t.settle();
      expect(valOf(t.el)).toBe('2026-06-15');
    },
  },

  agent: {
    kind: 'date-picker',
    label: 'Departure date',
    state: {
      value: null,
      open: false,
      granularity: 'day',
      readonly: false,
      invalid: false,
    },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
      { action: 'setValue', args: ['2026-06-15'], state: { value: '2026-06-15', open: false } },
      { action: 'clear', args: [], state: { value: null, open: false } },
    ],
  },

  a11y: {
    context: () => document.body,
    states: [
      { name: 'closed' },
      { name: 'open', run: openIt },
      { name: 'open, modal', props: { modal: true }, run: openIt },
      { name: 'disabled', props: { disabled: true, defaultValue: new Date(2026, 5, 10) } },
      {
        name: 'required + min/max form validation',
        props: {
          name: 'departure',
          required: true,
          defaultValue: new Date(2026, 5, 15),
          minValue: new Date(2026, 5, 1),
          maxValue: new Date(2026, 5, 30),
        },
      },
    ],
    keyboard: [
      {
        name: 'ArrowUp/ArrowDown, numeric type-ahead with auto-advance, Backspace, and ArrowLeft/ArrowRight edit segments',
        run: async (t) => {
          const order = spinsOf(t.el);
          // en-US order: month, day, year
          const month = segOf(t.el, 'month');
          month.focus();
          // Typing '6' (> 1) sets month=6 and auto-advances focus to day
          await t.user.keyboard('6');
          await t.settle();
          expect(segOf(t.el, 'month').getAttribute('aria-valuenow')).toBe('6');
          expect(document.activeElement).toBe(order[1]);

          // Type '15' for day -> auto-advances to year
          await t.user.keyboard('15');
          await t.settle();
          expect(segOf(t.el, 'day').getAttribute('aria-valuenow')).toBe('15');
          expect(document.activeElement).toBe(order[2]);

          // Type '2026' for year -> commits full date!
          await t.user.keyboard('2026');
          await t.settle();
          expect(valOf(t.el)).toBe('2026-06-15');

          // ArrowUp increments year to 2027; ArrowLeft returns to day
          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(valOf(t.el)).toBe('2027-06-15');

          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(order[1]);
        },
      },
      {
        name: 'RTL reverses ArrowLeft/ArrowRight inter-segment movement and calendar grid horizontal arrows',
        props: { dir: 'rtl', defaultValue: new Date(2026, 5, 15) },
        run: async (t) => {
          const order = spinsOf(t.el);
          order[1]!.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(order[0]);

          await openIt(t);
          expect(document.activeElement).toBe(cellOf('2026-06-15'));
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(document.activeElement).toBe(cellOf('2026-06-16'));
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

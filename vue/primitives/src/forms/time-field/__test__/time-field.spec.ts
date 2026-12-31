import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const segOf = (el: HTMLElement, part: string) =>
  el.querySelector<HTMLElement>(`[data-segment="${part}"]`)!;
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;
const formOf = (el: HTMLElement) => el.querySelector('form')!;

runComponentSpec(defineComponentSpec({
  name: 'time-field',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => segOf(el, 'hour'),

  render: [
    {
      name: 'renders localized spinbutton segments with initial value',
      run: (t) => {
        const hour = segOf(t.el, 'hour');
        const minute = segOf(t.el, 'minute');
        expect(hour.getAttribute('role')).toBe('spinbutton');
        expect(hour.getAttribute('aria-valuenow')).toBe('14');
        expect(hour.textContent?.trim()).toBe('14');
        expect(minute.getAttribute('aria-valuenow')).toBe('30');
        expect(minute.textContent?.trim()).toBe('30');
        expect(outputOf(t.el)).toBe('14:30');
      },
    },
    {
      name: 'supports 12-hour clock with dayPeriod toggling',
      props: { hourCycle: 12, locale: 'en-US' },
      run: async (t) => {
        const hour = segOf(t.el, 'hour');
        const period = segOf(t.el, 'dayPeriod');
        expect(hour.textContent?.trim()).toBe('02');
        period.focus();
        await t.user.keyboard('a');
        await t.settle();
        expect(outputOf(t.el)).toBe('02:30');
        await t.user.keyboard('p');
        await t.settle();
        expect(outputOf(t.el)).toBe('14:30');
      },
    },
    {
      name: 'supports seconds granularity and min/max invalid state',
      props: {
        granularity: 'second',
        defaultValue: { hour: 9, minute: 5, second: 10 },
        minValue: { hour: 10, minute: 0, second: 0 },
      },
      run: (t) => {
        expect(segOf(t.el, 'second').textContent?.trim()).toBe('10');
        expect(t.el.querySelector('[data-time-field]')?.hasAttribute('data-invalid')).toBe(true);
        expect(segOf(t.el, 'hour').getAttribute('aria-invalid')).toBe('true');
      },
    },
    {
      name: 'submits ISO time in a form when name is set',
      props: { name: 'startTime' },
      run: async (t) => {
        const data = new FormData(formOf(t.el));
        expect(data.get('startTime')).toBe('14:30');
        const hour = segOf(t.el, 'hour');
        hour.focus();
        await t.user.keyboard('{ArrowUp}');
        await t.settle();
        expect(new FormData(formOf(t.el)).get('startTime')).toBe('15:30');
      },
    },
    {
      name: 'blocks editing when disabled or readonly',
      props: { readonly: true },
      run: async (t) => {
        const hour = segOf(t.el, 'hour');
        hour.focus();
        await t.user.keyboard('{ArrowUp}9');
        await t.settle();
        expect(outputOf(t.el)).toBe('14:30');
      },
    },
  ],

  ssr: {
    afterHydrate: async (t) => {
      const hour = segOf(t.el, 'hour');
      expect(hour.getAttribute('aria-valuenow')).toBe('14');
      hour.focus();
      await t.user.keyboard('{ArrowUp}');
      await t.settle();
      expect(outputOf(t.el)).toBe('15:30');
    },
  },

  agent: {
    kind: 'time-field',
    label: 'Appointment time',
    state: { value: '14:30', hour: 14, minute: 30, second: null, invalid: false },
    steps: [
      { action: 'setValue', args: ['09:45'], state: { value: '09:45', hour: 9, minute: 45 } },
    ],
  },

  a11y: {
    states: [
      { name: '24-hour default' },
      { name: '12-hour', props: { hourCycle: 12, locale: 'en-US' } },
      { name: 'invalid', props: { defaultValue: { hour: 9, minute: 5 }, minValue: { hour: 10, minute: 0 } } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [{
      name: 'ArrowUp/Down step, ArrowRight/Left move focus, digits enter and auto-advance, Backspace clears',
      run: async (t) => {
        const hour = segOf(t.el, 'hour');
        const minute = segOf(t.el, 'minute');
        hour.focus();
        await t.user.keyboard('{ArrowUp}');
        await t.settle();
        expect(outputOf(t.el)).toBe('15:30');

        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(document.activeElement).toBe(minute);

        await t.user.keyboard('{PageUp}');
        await t.settle();
        expect(outputOf(t.el)).toBe('15:35');

        await t.user.keyboard('{ArrowLeft}');
        await t.settle();
        expect(document.activeElement).toBe(hour);

        // Typing '0' then '8' sets hour to 08 and auto-advances to minute
        await t.user.keyboard('08');
        await t.settle();
        expect(outputOf(t.el)).toBe('08:35');
        expect(document.activeElement).toBe(minute);

        // Backspace clears minute segment
        await t.user.keyboard('{Backspace}');
        await t.settle();
        expect(minute.hasAttribute('data-placeholder')).toBe(true);
      },
    }],
  },
}));

import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const stepOf = (el: HTMLElement) => Number(el.querySelector('[data-step]')!.textContent);
const triggersOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLButtonElement>('button[aria-labelledby]')];
const itemsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[data-state]:not(button):not(span):not([aria-hidden])')];
const statusOf = (el: HTMLElement) => el.querySelector('[role="status"]')!.textContent!.trim();
const nextOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-next]')!;
const prevOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('[data-prev]')!;

runComponentSpec(defineComponentSpec({
  name: 'stepper',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="group"]')!,

  render: [
    {
      name: 'renders the steps with their states, names and descriptions',
      props: { defaultValue: 2 },
      run: (t) => {
        expect(t.target.getAttribute('data-orientation')).toBe('horizontal');
        expect(t.target.hasAttribute('data-linear')).toBe(true);
        expect(itemsOf(t.el).map(item => item.getAttribute('data-state'))).toEqual(['completed', 'active', 'inactive', 'inactive']);
        expect(itemsOf(t.el)[1]!.getAttribute('aria-current')).toBe('step');
        const trigger = triggersOf(t.el)[1]!;
        const names = trigger.getAttribute('aria-labelledby')!.split(' ').map(id => t.el.querySelector(`[id="${id}"]`)!.textContent!.trim());
        expect(names).toEqual(['2', 'Address']);
        expect(t.el.querySelector(`[id="${trigger.getAttribute('aria-describedby')}"]`)!.textContent!.trim()).toBe('About Address');
        expect(trigger.textContent!.trim()).toBe('2');
        expect(statusOf(t.el), 'nothing to announce on load').toBe('');
        expect(t.el.querySelector('[aria-hidden="true"][data-state]')!.getAttribute('data-orientation')).toBe('horizontal');
      },
    },
    {
      name: 'linear: only up to the next step can be reached',
      run: async (t) => {
        const triggers = triggersOf(t.el);
        expect(triggers.map(trigger => trigger.disabled)).toEqual([false, false, true, true]);
        await t.user.click(triggers[1]!);
        await t.settle();
        expect(stepOf(t.el)).toBe(2);
        expect(triggersOf(t.el)[2]!.disabled).toBe(false);
        expect(statusOf(t.el)).toBe('Step 2 of 4');
      },
    },
    {
      name: 'not linear: any step can be reached',
      props: { linear: false },
      run: async (t) => {
        await t.user.click(triggersOf(t.el)[3]!);
        await t.settle();
        expect(stepOf(t.el)).toBe(4);
        expect(nextOf(t.el).disabled).toBe(true);
        await t.user.click(triggersOf(t.el)[0]!);
        await t.settle();
        expect(stepOf(t.el)).toBe(1);
      },
    },
    {
      name: 'next and back follow the reachable steps',
      run: async (t) => {
        expect(prevOf(t.el).disabled).toBe(true);
        await t.user.click(nextOf(t.el));
        await t.user.click(nextOf(t.el));
        await t.settle();
        expect(stepOf(t.el)).toBe(3);
        await t.user.click(prevOf(t.el));
        await t.settle();
        expect(stepOf(t.el)).toBe(2);
      },
    },
    {
      name: 'a disabled step cannot be reached',
      props: { disabledStep: 2 },
      run: async (t) => {
        expect(triggersOf(t.el)[1]!.disabled).toBe(true);
        expect(nextOf(t.el).disabled).toBe(true);
        expect(itemsOf(t.el)[1]!.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true, defaultValue: 2 },
      run: (t) => {
        expect(triggersOf(t.el).every(trigger => trigger.disabled)).toBe(true);
        expect(nextOf(t.el).disabled).toBe(true);
        expect(prevOf(t.el).disabled).toBe(true);
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('role')).toBe('group'),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-current="step"');
      expect(html).toContain('role="status"');
    },
    afterHydrate: async (t) => {
      await t.user.click(nextOf(t.el));
      await t.settle();
      expect(stepOf(t.el)).toBe(2);
      expect(statusOf(t.el)).toBe('Step 2 of 4');
    },
  },

  agent: {
    kind: 'stepper',
    label: 'Checkout',
    props: { linear: false },
    state: { value: 1, total: 4, actions: ['goTo', 'next', 'prev', 'press'] },
    steps: [
      { action: 'goTo', args: [3], state: { value: 3 } },
      { action: 'next', args: [], state: { value: 4 } },
      { action: 'prev', args: [], state: { value: 3 } },
    ],
  },

  a11y: {
    states: [
      { name: 'first step' },
      { name: 'middle step', props: { defaultValue: 3 } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'vertical', props: { orientation: 'vertical' } },
    ],
    keyboard: [
      {
        name: 'one tab stop on the current step; arrows, Home and End move among reachable steps',
        props: { defaultValue: 2 },
        run: async (t) => {
          expect(triggersOf(t.el).map(trigger => trigger.tabIndex)).toEqual([-1, 0, -1, -1]);
          triggersOf(t.el)[1]!.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement, 'step 4 is out of reach').toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(triggersOf(t.el)[0]);
          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(stepOf(t.el)).toBe(3);
          await t.user.keyboard('{ArrowLeft} ');
          await t.settle();
          expect(stepOf(t.el)).toBe(2);
        },
      },
      {
        name: 'vertical: up and down move',
        props: { orientation: 'vertical', linear: false },
        run: async (t) => {
          triggersOf(t.el)[0]!.focus();
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
        },
      },
      {
        name: 'right to left: the arrows follow the reading direction',
        props: { dir: 'rtl', linear: false },
        run: async (t) => {
          triggersOf(t.el)[0]!.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
        },
      },
    ],
  },
}));

import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const valueOf = (el: HTMLElement) => JSON.parse(el.querySelector('[data-value]')!.textContent!) as unknown;
const triggersOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLButtonElement>('button[aria-expanded]')];
const triggerOf = (el: HTMLElement, name: string) => triggersOf(el).find(trigger => trigger.textContent!.trim() === name)!;
const regionsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="region"]')];
const expanded = (el: HTMLElement) => triggersOf(el).map(trigger => trigger.getAttribute('aria-expanded') === 'true');

runComponentSpec(defineComponentSpec({
  name: 'accordion',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-orientation]')!,

  render: [
    {
      name: 'renders the sections closed, headers around the triggers',
      run: (t) => {
        expect(expanded(t.el)).toEqual([false, false, false]);
        expect(regionsOf(t.el)).toHaveLength(0);
        expect(triggersOf(t.el)[0]!.parentElement!.tagName).toMatch(/^H[23]$/);
        expect(t.target.getAttribute('data-orientation')).toBe('vertical');
      },
    },
    {
      name: 'single: opening a section closes the other; the open one stays',
      run: async (t) => {
        await t.user.click(triggerOf(t.el, 'Shipping'));
        await t.settle();
        expect(valueOf(t.el)).toBe('shipping');
        const region = regionsOf(t.el)[0]!;
        expect(region.getAttribute('aria-labelledby')).toBe(triggerOf(t.el, 'Shipping').id);
        expect(triggerOf(t.el, 'Shipping').getAttribute('aria-controls')).toBe(region.id);
        expect(triggerOf(t.el, 'Shipping').getAttribute('aria-disabled')).toBe('true');
        await t.user.click(triggerOf(t.el, 'Returns'));
        await t.settle();
        expect(valueOf(t.el)).toBe('returns');
        expect(expanded(t.el)).toEqual([false, true, false]);
        // aria-disabled: a user click would be refused by the test driver, so the DOM click.
        triggerOf(t.el, 'Returns').click();
        await t.settle();
        expect(valueOf(t.el), 'not collapsible').toBe('returns');
      },
    },
    {
      name: 'single and collapsible: the open section closes',
      props: { collapsible: true, defaultValue: 'shipping' },
      run: async (t) => {
        expect(triggerOf(t.el, 'Shipping').hasAttribute('aria-disabled')).toBe(false);
        await t.user.click(triggerOf(t.el, 'Shipping'));
        await t.settle();
        expect(valueOf(t.el)).toBe(null);
        expect(expanded(t.el)).toEqual([false, false, false]);
      },
    },
    {
      name: 'multiple: sections open and close independently',
      props: { type: 'multiple', defaultValue: ['returns'] },
      run: async (t) => {
        await t.user.click(triggerOf(t.el, 'Shipping'));
        await t.settle();
        expect(valueOf(t.el)).toEqual(['returns', 'shipping']);
        await t.user.click(triggerOf(t.el, 'Returns'));
        await t.settle();
        expect(valueOf(t.el)).toEqual(['shipping']);
      },
    },
    {
      name: 'a list as the value means multiple',
      props: { defaultValue: [] },
      run: async (t) => {
        await t.user.click(triggerOf(t.el, 'Shipping'));
        await t.user.click(triggerOf(t.el, 'Warranty'));
        await t.settle();
        expect(valueOf(t.el)).toEqual(['shipping', 'warranty']);
      },
    },
    {
      name: 'carries the content size for CSS animations',
      props: { defaultValue: 'shipping' },
      run: async (t) => {
        await t.settle();
        const region = regionsOf(t.el)[0]!;
        expect(region.style.getPropertyValue('--accordion-content-height')).toMatch(/^\d+(\.\d+)?px$/);
        expect(region.style.getPropertyValue('--collapsible-content-height')).toBe('');
      },
    },
    {
      name: 'keeps closed content findable and opens when it is found',
      props: { unmountOnHide: false },
      run: async (t) => {
        const region = regionsOf(t.el)[1]!;
        expect(region.getAttribute('hidden')).toBe('until-found');
        region.dispatchEvent(new Event('beforematch'));
        await t.settle();
        expect(valueOf(t.el)).toBe('returns');
        expect(region.hasAttribute('hidden')).toBe(false);
      },
    },
    {
      name: 'a disabled section stays put',
      props: { disabledItem: 'returns' },
      run: async (t) => {
        expect(triggerOf(t.el, 'Returns').disabled).toBe(true);
        triggerOf(t.el, 'Returns').click();
        await t.settle();
        expect(valueOf(t.el)).toBe(null);
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: (t) => {
        expect(triggersOf(t.el).every(trigger => trigger.disabled)).toBe(true);
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('data-orientation')).toBe('vertical'),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-expanded="false"');
      expect(html).toContain('Shipping');
    },
    afterHydrate: async (t) => {
      await t.user.click(triggerOf(t.el, 'Warranty'));
      await t.settle();
      expect(valueOf(t.el)).toBe('warranty');
      expect(regionsOf(t.el)).toHaveLength(1);
    },
  },

  agent: {
    kind: 'collapsible',
    label: 'Returns',
    state: { open: false, actions: ['setOpen'] },
    steps: [
      { action: 'setOpen', args: [true], state: { open: true } },
    ],
  },

  a11y: {
    states: [
      { name: 'closed' },
      { name: 'one open', props: { defaultValue: 'shipping' } },
      { name: 'multiple open', props: { type: 'multiple', defaultValue: ['shipping', 'warranty'] } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'closed, kept findable', props: { unmountOnHide: false } },
    ],
    keyboard: [
      {
        name: 'every trigger is in the tab order',
        run: async (t) => {
          expect(triggersOf(t.el).map(trigger => trigger.tabIndex)).toEqual([0, 0, 0]);
          triggersOf(t.el)[0]!.focus();
          await t.user.tab();
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
        },
      },
      {
        name: 'arrows move between triggers and wrap; Home and End; Enter and Space toggle',
        props: { type: 'multiple' },
        run: async (t) => {
          triggersOf(t.el)[0]!.focus();
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
          await t.user.keyboard('{ArrowUp}{ArrowUp}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(triggersOf(t.el)[0]);
          await t.user.keyboard('{End}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(valueOf(t.el)).toEqual(['warranty']);
          await t.user.keyboard('{Home} ');
          await t.settle();
          expect(valueOf(t.el)).toEqual(['warranty', 'shipping']);
        },
      },
      {
        name: 'skips a disabled trigger; no wrap with loop off',
        props: { disabledItem: 'returns', loop: false },
        run: async (t) => {
          triggersOf(t.el)[0]!.focus();
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(triggersOf(t.el)[2]);
        },
      },
      {
        name: 'horizontal: left and right follow the reading direction',
        props: { orientation: 'horizontal', dir: 'rtl' },
        run: async (t) => {
          triggersOf(t.el)[0]!.focus();
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(triggersOf(t.el)[0]);
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(triggersOf(t.el)[1]);
        },
      },
    ],
  },
}));

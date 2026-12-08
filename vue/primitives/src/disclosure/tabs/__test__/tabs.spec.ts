import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const tabOf = (el: HTMLElement, label: string) =>
  [...el.querySelectorAll<HTMLElement>('[role="tab"]')].find(tab => tab.textContent!.trim() === label)!;
const selectedOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.textContent!.trim();
const panelsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
const visiblePanelOf = (el: HTMLElement) => panelsOf(el).find(panel => !panel.hidden)?.textContent!.trim();

async function press(t: SpecContext, from: string, keys: string) {
  tabOf(t.el, from).focus();
  await t.user.keyboard(keys);
  await t.settle();
}

const focusedLabel = () => (document.activeElement as HTMLElement).textContent!.trim();

runComponentSpec(defineComponentSpec({
  name: 'tabs',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="tab"]')!,

  render: [
    {
      name: 'renders a tab list with the selected tab and its panel only',
      run: (t) => {
        const account = tabOf(t.el, 'Account');
        const [panel] = panelsOf(t.el);
        expect(t.el.querySelector('[role="tablist"]')!.getAttribute('aria-orientation')).toBe('horizontal');
        expect(account.getAttribute('aria-selected')).toBe('true');
        expect(account.dataset.state).toBe('active');
        expect(panelsOf(t.el)).toHaveLength(1);
        expect(account.getAttribute('aria-controls')).toBe(panel!.id);
        expect(panel!.getAttribute('aria-labelledby')).toBe(account.id);
        expect(tabOf(t.el, 'Password').hasAttribute('aria-controls')).toBe(false);
      },
    },
    {
      name: 'selects a tab on click',
      run: async (t) => {
        await t.user.click(tabOf(t.el, 'Billing'));
        await t.settle();
        expect(selectedOf(t.el)).toBe('Billing');
        expect(visiblePanelOf(t.el)).toBe('Billing settings');
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(tabOf(t.el, 'Password'));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('password');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'arrows move focus and select, wrapping at the ends',
      run: async (t) => {
        await press(t, 'Account', '{ArrowRight}');
        expect(focusedLabel()).toBe('Password');
        expect(selectedOf(t.el)).toBe('Password');
        await press(t, 'Account', '{ArrowLeft}');
        expect(focusedLabel()).toBe('Billing');
        expect(visiblePanelOf(t.el)).toBe('Billing settings');
      },
    },
    {
      name: 'Home/End and PageUp/PageDown jump to the ends',
      run: async (t) => {
        await press(t, 'Account', '{End}');
        expect(focusedLabel()).toBe('Billing');
        await press(t, 'Billing', '{Home}');
        expect(focusedLabel()).toBe('Account');
        await press(t, 'Account', '{PageDown}');
        expect(focusedLabel()).toBe('Billing');
        await press(t, 'Billing', '{PageUp}');
        expect(focusedLabel()).toBe('Account');
      },
    },
    {
      name: 'skips a disabled tab',
      props: { lockPassword: true },
      run: async (t) => {
        await press(t, 'Account', '{ArrowRight}');
        expect(focusedLabel()).toBe('Billing');
        expect((tabOf(t.el, 'Password') as HTMLButtonElement).disabled).toBe(true);
      },
    },
    {
      name: 'uses up and down when vertical',
      props: { orientation: 'vertical' },
      run: async (t) => {
        expect(t.el.querySelector('[role="tablist"]')!.getAttribute('aria-orientation')).toBe('vertical');
        await press(t, 'Account', '{ArrowRight}');
        expect(focusedLabel()).toBe('Account');
        await press(t, 'Account', '{ArrowDown}');
        expect(focusedLabel()).toBe('Password');
      },
    },
    {
      name: 'reverses left and right in rtl',
      props: { dir: 'rtl' },
      run: async (t) => {
        await press(t, 'Account', '{ArrowLeft}');
        expect(focusedLabel()).toBe('Password');
      },
    },
    {
      name: 'manual activation: arrows only move focus, Enter selects',
      props: { activationMode: 'manual' },
      run: async (t) => {
        await press(t, 'Account', '{ArrowRight}');
        expect(focusedLabel()).toBe('Password');
        expect(selectedOf(t.el)).toBe('Account');
        await t.user.keyboard('{Enter}');
        await t.settle();
        expect(selectedOf(t.el)).toBe('Password');
      },
    },
    {
      name: 'keeps the tab stop on the selected tab when focus leaves',
      props: { activationMode: 'manual' },
      run: async (t) => {
        await press(t, 'Account', '{ArrowRight}');
        expect(tabOf(t.el, 'Password').tabIndex).toBe(0);
        expect(tabOf(t.el, 'Account').tabIndex).toBe(-1);
        await t.user.tab();
        await t.settle();
        expect(tabOf(t.el, 'Account').tabIndex).toBe(0);
        expect(tabOf(t.el, 'Password').tabIndex).toBe(-1);
      },
    },
    {
      name: 'does nothing while disabled',
      props: { disabled: true },
      run: async (t) => {
        tabOf(t.el, 'Billing').click();
        await t.settle();
        expect(selectedOf(t.el)).toBe('Account');
      },
    },
    {
      name: 'keeps inactive panels in the page, hidden',
      props: { unmountOnHide: false },
      run: async (t) => {
        expect(panelsOf(t.el)).toHaveLength(3);
        expect(panelsOf(t.el).filter(panel => panel.hidden)).toHaveLength(2);
        expect(tabOf(t.el, 'Billing').getAttribute('aria-controls')).toBe(panelsOf(t.el)[2]!.id);
      },
    },
    {
      name: 'the indicator follows the selected tab',
      run: async (t) => {
        const indicator = () => t.el.querySelector<HTMLElement>('.indicator')!;
        await t.settle();
        const first = Number.parseFloat(indicator().style.getPropertyValue('--tabs-indicator-position'));
        expect(Number.parseFloat(indicator().style.getPropertyValue('--tabs-indicator-size'))).toBeGreaterThan(0);
        await t.user.click(tabOf(t.el, 'Billing'));
        await t.settle();
        expect(Number.parseFloat(indicator().style.getPropertyValue('--tabs-indicator-position'))).toBeGreaterThan(first);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="tablist"');
      expect(html).toContain('aria-selected="true"');
      expect(html).toContain('Account settings');
      expect(html).not.toContain('Billing settings');
    },
    afterHydrate: async (t) => {
      await t.user.click(tabOf(t.el, 'Billing'));
      await t.settle();
      expect(visiblePanelOf(t.el)).toBe('Billing settings');
    },
  },

  agent: {
    kind: 'tabs',
    label: 'Settings',
    state: { value: 'account', actions: ['setValue', 'press'] },
    steps: [
      { action: 'setValue', args: ['Billing'], state: { value: 'billing' } },
      { action: 'setValue', args: ['password'], state: { value: 'password' } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'a disabled tab', props: { lockPassword: true } },
      { name: 'inactive panels kept', props: { unmountOnHide: false } },
    ],
    keyboard: [
      {
        name: 'Tab enters on the selected tab, then the panel',
        props: { defaultValue: 'password' },
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(focusedLabel()).toBe('Password');
          await t.user.tab();
          expect(document.activeElement!.getAttribute('role')).toBe('tabpanel');
        },
      },
      {
        name: 'Space selects in manual mode',
        props: { activationMode: 'manual' },
        run: async (t) => {
          await press(t, 'Account', '{ArrowRight}{Space}');
          expect(selectedOf(t.el)).toBe('Password');
        },
      },
    ],
  },
}));

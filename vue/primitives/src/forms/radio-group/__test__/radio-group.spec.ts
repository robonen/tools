import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import RadioComponent from './__fixtures__/RadioComponent.vue';
import RadioComposable from './__fixtures__/RadioComposable.vue';
import RadioTemplate from './__fixtures__/RadioTemplate.vue';
import Template from './__fixtures__/Template.vue';

const itemOf = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!;
const items = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="radio"]')];
const checkedOf = (el: HTMLElement) => el.getAttribute('aria-checked');
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const groupOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[aria-label="Plan"]')!;
const resetOf = (el: HTMLElement) => el.querySelector<HTMLElement>('button[type="reset"]')!;

runComponentSpec(defineComponentSpec({
  name: 'radio group',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => itemOf(el, 'starter'),

  render: [
    {
      name: 'renders a radio group with the default checked',
      run: (t) => {
        expect(groupOf(t.el).getAttribute('role')).toBe('radiogroup');
        expect(groupOf(t.el).hasAttribute('aria-orientation')).toBe(false);
        expect(items(t.el).map(checkedOf)).toEqual(['true', 'false', 'false']);
        expect(t.target.getAttribute('type')).toBe('button');
        expect(t.target.dataset.state).toBe('checked');
        expect(itemOf(t.el, 'pro').dataset.state).toBe('unchecked');
      },
    },
    {
      name: 'shows the indicator of the checked radio only',
      run: async (t) => {
        expect(t.target.querySelector('.dot')).not.toBeNull();
        expect(itemOf(t.el, 'pro').querySelector('.dot')).toBeNull();
        await t.user.click(itemOf(t.el, 'pro'));
        await t.settle();
        expect(itemOf(t.el, 'pro').querySelector('.dot')?.getAttribute('data-state')).toBe('checked');
        await expect.poll(() => t.target.querySelector('.dot')).toBeNull();
      },
    },
    {
      name: 'a click checks, and clicking the checked radio keeps it checked',
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'team'));
        await t.settle();
        expect(items(t.el).map(checkedOf)).toEqual(['false', 'false', 'true']);
        await t.user.click(itemOf(t.el, 'team'));
        await t.settle();
        expect(items(t.el).map(checkedOf)).toEqual(['false', 'false', 'true']);
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'pro'));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('pro');
      },
    },
    {
      name: 'disables every radio',
      props: { disabled: true },
      run: async (t) => {
        expect(groupOf(t.el).getAttribute('aria-disabled')).toBe('true');
        expect((itemOf(t.el, 'pro') as HTMLButtonElement).disabled).toBe(true);
        itemOf(t.el, 'pro').click();
        await t.settle();
        expect(checkedOf(itemOf(t.el, 'pro'))).toBe('false');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(groupOf(t.el).classList.contains('mine')).toBe(true),
    },
    {
      name: 'is one tab stop on the checked radio; arrows move, check and skip disabled radios',
      props: { lockPro: true, defaultValue: 'team' },
      run: async (t) => {
        expect(items(t.el).map(item => item.tabIndex)).toEqual([-1, -1, 0]);
        itemOf(t.el, 'team').focus();
        await t.user.keyboard('{ArrowDown}');
        await t.settle();
        expect(document.activeElement, 'wraps to the start').toBe(t.target);
        expect(checkedOf(t.target)).toBe('true');
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(document.activeElement, 'skips the disabled pro').toBe(itemOf(t.el, 'team'));
        expect(checkedOf(itemOf(t.el, 'team'))).toBe('true');
      },
    },
    {
      name: 'without a checked radio, the first enabled one is the tab stop',
      props: { defaultValue: '' },
      run: t => expect(items(t.el).map(item => item.tabIndex)).toEqual([0, -1, -1]),
    },
    {
      name: 'orientation limits the arrow keys to one axis',
      props: { orientation: 'vertical' },
      run: async (t) => {
        expect(groupOf(t.el).getAttribute('aria-orientation')).toBe('vertical');
        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        expect(document.activeElement).toBe(t.target);
        await t.user.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(itemOf(t.el, 'pro'));
      },
    },
    {
      name: 'submits the checked value under the group name',
      props: { name: 'plan' },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).getAll('plan')).toEqual(['starter']);
        await t.user.click(itemOf(t.el, 'team'));
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('plan')).toEqual(['team']);
      },
    },
    {
      name: 'requires a checked radio',
      props: { name: 'plan', required: true, defaultValue: '' },
      run: async (t) => {
        expect(groupOf(t.el).getAttribute('aria-required')).toBe('true');
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(itemOf(t.el, 'pro'));
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'plan' },
      run: async (t) => {
        await t.user.click(itemOf(t.el, 'team'));
        await t.settle();
        await t.user.click(resetOf(t.el));
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(new FormData(formOf(t.el)).getAll('plan')).toEqual(['starter']);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="radiogroup"');
      expect(html).toContain('aria-checked="true"');
      expect(html).toContain('class="dot"');
    },
    afterHydrate: async (t) => {
      await t.user.click(itemOf(t.el, 'pro'));
      await t.settle();
      expect(checkedOf(itemOf(t.el, 'pro'))).toBe('true');
    },
  },

  agent: {
    kind: 'radio-group',
    label: 'Plan',
    state: { value: 'starter', actions: ['setValue', 'press'] },
    steps: [
      { action: 'setValue', args: ['pro'], state: { value: 'pro' } },
      { action: 'setValue', args: ['team'], state: { value: 'team' } },
    ],
  },

  a11y: {
    states: [
      { name: 'checked' },
      { name: 'none checked', props: { defaultValue: '' } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'in a form', props: { name: 'plan', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the checked radio, and leaves the group on the next Tab',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
          await t.user.tab();
          expect(document.activeElement).toBe(resetOf(t.el));
        },
      },
      {
        name: 'arrows move focus and check, Home and End jump to the ends',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          expect(document.activeElement).toBe(itemOf(t.el, 'pro'));
          expect(checkedOf(itemOf(t.el, 'pro'))).toBe('true');
          await t.user.keyboard('{End}');
          await t.settle();
          expect(checkedOf(itemOf(t.el, 'team'))).toBe('true');
          await t.user.keyboard('{ArrowUp}{Home}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
      {
        name: 'Space checks the focused radio, Enter does not',
        props: { defaultValue: '' },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('false');
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
    ],
  },
}));

runComponentSpec(defineComponentSpec({
  name: 'radio',
  fixtures: { composable: RadioComposable, component: RadioComponent, template: RadioTemplate },
  target: el => el.querySelector<HTMLElement>('[role="radio"]')!,

  render: [
    {
      name: 'renders an unchecked radio',
      run: (t) => {
        expect(t.target.tagName).toBe('BUTTON');
        expect(t.target.getAttribute('type')).toBe('button');
        expect(checkedOf(t.target)).toBe('false');
        expect(t.target.dataset.state).toBe('unchecked');
        expect(t.target.querySelector('.dot')).toBeNull();
      },
    },
    {
      name: 'a click checks it for good',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(t.target.querySelector('.dot')).not.toBeNull();
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect((t.target as HTMLButtonElement).disabled).toBe(true);
        t.target.click();
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('true');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.target.classList.contains('mine')).toBe(true),
    },
    {
      name: 'submits its value while checked, is required, and resets',
      props: { name: 'terms', required: true },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('terms')).toBe('yes');
        expect(formOf(t.el).checkValidity()).toBe(true);
        await t.user.click(resetOf(t.el));
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
        expect(new FormData(formOf(t.el)).get('terms')).toBeNull();
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="radio"');
      expect(html).toContain('aria-checked="false"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(checkedOf(t.target)).toBe('true');
    },
  },

  agent: {
    kind: 'radio',
    label: 'Accept',
    state: { checked: false, actions: ['setChecked'] },
    steps: [
      { action: 'setChecked', args: [true], state: { checked: true } },
      { action: 'setChecked', args: [false], state: { checked: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'unchecked' },
      { name: 'checked', props: { defaultChecked: true } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'terms', required: true } },
    ],
    keyboard: [
      {
        name: 'Space checks, Enter does not',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('false');
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
    ],
  },
}));

import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import GroupComponent from './__fixtures__/GroupComponent.vue';
import GroupComposable from './__fixtures__/GroupComposable.vue';
import GroupTemplate from './__fixtures__/GroupTemplate.vue';
import Template from './__fixtures__/Template.vue';

const checkedOf = (el: HTMLElement) => el.getAttribute('aria-checked');
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const indicatorOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="checkbox"] span');
const boxOf = (el: HTMLElement, label: string) => el.querySelector<HTMLElement>(`[role="checkbox"][aria-label="${label}"]`)!;
const resetOf = (el: HTMLElement) => el.querySelector<HTMLElement>('button[type="reset"]')!;

runComponentSpec(defineComponentSpec({
  name: 'checkbox',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="checkbox"]')!,

  render: [
    {
      name: 'renders a checkbox button, unchecked, without an indicator',
      run: (t) => {
        expect(t.target.tagName).toBe('BUTTON');
        expect(t.target.getAttribute('type')).toBe('button');
        expect(checkedOf(t.target)).toBe('false');
        expect(t.target.dataset.state).toBe('unchecked');
        expect(indicatorOf(t.el)).toBeNull();
      },
    },
    {
      name: 'toggles on click and shows the indicator while checked',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        expect(indicatorOf(t.el)!.dataset.state).toBe('checked');
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
        expect(indicatorOf(t.el)).toBeNull();
      },
    },
    {
      name: 'shows the indeterminate state as mixed and checks from it',
      props: { defaultChecked: 'indeterminate' },
      run: async (t) => {
        expect(checkedOf(t.target)).toBe('mixed');
        expect(t.target.dataset.state).toBe('indeterminate');
        expect(indicatorOf(t.el)!.dataset.state).toBe('indeterminate');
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
        expect(t.target.dataset.disabled).toBe('');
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
      name: 'submits its value with the form while checked',
      props: { name: 'terms', defaultChecked: true },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('terms')).toBe('true');
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).get('terms')).toBeNull();
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'terms', defaultChecked: 'indeterminate' },
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        await t.user.click(resetOf(t.el));
        await t.settle();
        expect(checkedOf(t.target)).toBe('mixed');
        expect(new FormData(formOf(t.el)).get('terms')).toBeNull();
      },
    },
    {
      name: 'is required for the form',
      props: { name: 'terms', required: true },
      run: async (t) => {
        expect(t.target.getAttribute('aria-required')).toBe('true');
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(t.target);
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
    {
      name: 'renders no form input without a name',
      run: t => expect(t.el.querySelector('input')).toBeNull(),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="checkbox"');
      expect(html).toContain('aria-checked="false"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(checkedOf(t.target)).toBe('true');
    },
  },

  agent: {
    kind: 'checkbox',
    label: 'Accept terms',
    props: { defaultChecked: 'indeterminate' },
    state: { checked: 'mixed', actions: ['setChecked'] },
    steps: [
      { action: 'setChecked', args: [true], state: { checked: true } },
      { action: 'setChecked', args: [false], state: { checked: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'unchecked' },
      { name: 'checked', props: { defaultChecked: true } },
      { name: 'indeterminate', props: { defaultChecked: 'indeterminate' } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'terms', required: true } },
    ],
    keyboard: [
      {
        name: 'Tab reaches the checkbox',
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
        },
      },
      {
        name: 'Space toggles',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
      {
        name: 'Enter does not toggle',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('false');
        },
      },
    ],
  },
}));

runComponentSpec(defineComponentSpec({
  name: 'checkbox group',
  fixtures: { composable: GroupComposable, component: GroupComponent, template: GroupTemplate },
  target: el => boxOf(el, 'All toppings'),

  render: [
    {
      name: 'checks the members in the selection and shows the parent as mixed',
      run: (t) => {
        expect(t.el.querySelector('[role="group"]')).not.toBeNull();
        expect(checkedOf(boxOf(t.el, 'cheese'))).toBe('true');
        expect(checkedOf(boxOf(t.el, 'mushrooms'))).toBe('false');
        expect(checkedOf(t.target)).toBe('mixed');
      },
    },
    {
      name: 'adds and removes a member value on click',
      run: async (t) => {
        await t.user.click(boxOf(t.el, 'olives'));
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'olives'))).toBe('true');
        await t.user.click(boxOf(t.el, 'cheese'));
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'cheese'))).toBe('false');
      },
    },
    {
      name: 'updates v-model',
      usages: ['component', 'template'],
      run: async (t) => {
        await t.user.click(boxOf(t.el, 'olives'));
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('cheese,olives');
      },
    },
    {
      name: 'the parent checks all, then unchecks all',
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('true');
        for (const label of ['cheese', 'mushrooms', 'olives'])
          expect(checkedOf(boxOf(t.el, label))).toBe('true');

        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(t.target)).toBe('false');
        expect(checkedOf(boxOf(t.el, 'cheese'))).toBe('false');
      },
    },
    {
      name: 'the parent leaves disabled members as they are',
      props: { defaultValue: [], lockOlives: true },
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'mushrooms'))).toBe('true');
        expect(checkedOf(boxOf(t.el, 'olives'))).toBe('false');
        expect(checkedOf(t.target)).toBe('mixed');
        await t.user.click(t.target);
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'cheese'))).toBe('false');
        expect(checkedOf(t.target)).toBe('false');
      },
    },
    {
      name: 'disables every checkbox',
      props: { disabled: true },
      run: async (t) => {
        expect(t.el.querySelector('[role="group"]')!.getAttribute('aria-disabled')).toBe('true');
        expect((boxOf(t.el, 'mushrooms') as HTMLButtonElement).disabled).toBe(true);
        boxOf(t.el, 'mushrooms').click();
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'mushrooms'))).toBe('false');
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('[role="group"]')!.classList.contains('mine')).toBe(true),
    },
    {
      name: 'submits each checked value under the group name',
      props: { name: 'toppings', defaultValue: ['olives', 'cheese'] },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).getAll('toppings')).toEqual(['cheese', 'olives']);
        await t.user.click(boxOf(t.el, 'cheese'));
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('toppings')).toEqual(['olives']);
      },
    },
    {
      name: 'requires one checked checkbox',
      props: { name: 'toppings', required: true, defaultValue: [] },
      run: async (t) => {
        expect(formOf(t.el).checkValidity()).toBe(false);
        await t.user.click(boxOf(t.el, 'mushrooms'));
        await t.settle();
        expect(formOf(t.el).checkValidity()).toBe(true);
      },
    },
    {
      name: 'with rovingFocus, is one tab stop with arrows between the checkboxes',
      props: { roving: true, lockOlives: true },
      run: async (t) => {
        const boxes = [...t.el.querySelectorAll<HTMLElement>('[role="checkbox"]')];
        expect(boxes.map(box => box.tabIndex)).toEqual([0, -1, -1, -1]);
        t.target.focus();
        await t.user.keyboard('{ArrowDown}');
        expect(document.activeElement).toBe(boxOf(t.el, 'cheese'));
        await t.user.keyboard('{ArrowDown}{ArrowDown}');
        expect(document.activeElement, 'skips the disabled olives').toBe(t.target);
        await t.user.keyboard('{End}{Space}');
        await t.settle();
        expect(checkedOf(boxOf(t.el, 'mushrooms'))).toBe('true');
      },
    },
    {
      name: 'restores its default when the form resets',
      props: { name: 'toppings' },
      run: async (t) => {
        await t.user.click(t.target);
        await t.settle();
        expect(new FormData(formOf(t.el)).getAll('toppings')).toEqual(['cheese', 'mushrooms', 'olives']);
        await t.user.click(resetOf(t.el));
        await t.settle();
        expect(checkedOf(t.target)).toBe('mixed');
        expect(new FormData(formOf(t.el)).getAll('toppings')).toEqual(['cheese']);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="group"');
      expect(html).toContain('aria-checked="mixed"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.target);
      await t.settle();
      expect(checkedOf(boxOf(t.el, 'olives'))).toBe('true');
    },
  },

  agent: {
    kind: 'checkbox',
    label: 'All toppings',
    state: { checked: 'mixed', actions: ['setChecked'] },
    steps: [
      { action: 'setChecked', args: [true], state: { checked: true } },
      { action: 'setChecked', args: [false], state: { checked: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'some checked' },
      { name: 'none checked', props: { defaultValue: [] } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'toppings', required: true, defaultValue: [] } },
    ],
    keyboard: [
      {
        name: 'Tab moves through every checkbox',
        run: async (t) => {
          t.target.focus();
          await t.user.tab();
          expect(document.activeElement).toBe(boxOf(t.el, 'cheese'));
          await t.user.tab();
          expect(document.activeElement).toBe(boxOf(t.el, 'mushrooms'));
        },
      },
      {
        name: 'Space on the parent checks all',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{Space}');
          await t.settle();
          expect(checkedOf(t.target)).toBe('true');
        },
      },
    ],
  },
}));

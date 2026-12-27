import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="progressbar"]')!;
const indOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-progress-indicator]')!;
const summaryOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-summary]')!.textContent!.trim();

runComponentSpec(defineComponentSpec({
  name: 'progress',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: rootOf,

  render: [
    {
      name: 'renders role="progressbar" with aria-valuemin/max/now/valuetext/label and matching indicator data-*',
      run: (t) => {
        const root = rootOf(t.el);
        const ind = indOf(t.el);

        expect(root.getAttribute('aria-valuemin')).toBe('0');
        expect(root.getAttribute('aria-valuemax')).toBe('100');
        expect(root.getAttribute('aria-valuenow')).toBe('40');
        expect(root.getAttribute('aria-valuetext')).toBe('40%');
        expect(root.getAttribute('aria-label')).toBe('Upload progress');
        expect(root.getAttribute('data-state')).toBe('loading');
        expect(root.getAttribute('data-value')).toBe('40');
        expect(root.getAttribute('data-max')).toBe('100');

        expect(ind.getAttribute('data-state')).toBe('loading');
        expect(ind.getAttribute('data-value')).toBe('40');
        expect(summaryOf(t.el)).toBe('loading|40');
      },
    },
    {
      name: 'transitions between loading, complete, and indeterminate states',
      run: async (t) => {
        await t.user.click(t.el.querySelector<HTMLElement>('[data-finish]')!);
        await t.settle();
        expect(rootOf(t.el).getAttribute('data-state')).toBe('complete');
        expect(rootOf(t.el).getAttribute('aria-valuenow')).toBe('100');
        expect(summaryOf(t.el)).toBe('complete|100');

        await t.user.click(t.el.querySelector<HTMLElement>('[data-indet]')!);
        await t.settle();
        expect(rootOf(t.el).getAttribute('data-state')).toBe('indeterminate');
        expect(rootOf(t.el).hasAttribute('aria-valuenow')).toBe(false);
        expect(indOf(t.el).hasAttribute('data-value')).toBe(false);
        expect(summaryOf(t.el)).toBe('indeterminate|null');
      },
    },
    {
      name: 'preserves custom classes on root and indicator in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(rootOf(t.el).classList.contains('custom-pr-root')).toBe(true);
        expect(indOf(t.el).classList.contains('custom-pr-ind')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="progressbar"');
      expect(html).toContain('aria-valuenow="40"');
      expect(html).toContain('aria-valuetext="40%"');
      expect(html).toContain('data-state="loading"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.el.querySelector<HTMLElement>('[data-finish]')!);
      await t.settle();
      expect(rootOf(t.el).getAttribute('data-state')).toBe('complete');
    },
  },

  agent: {
    kind: 'progress',
    label: 'Upload progress',
    state: {
      value: 40,
      max: 100,
      state: 'loading',
      percentage: 40,
      actions: [],
    },
    steps: [],
  },

  a11y: {
    states: [
      { name: 'determinate loading (40%)' },
      { name: 'complete (100%)', props: { initialValue: 100 } },
      { name: 'indeterminate (null)', props: { initialValue: null } },
    ],
    keyboard: [],
  },
}));

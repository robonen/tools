import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="img"], [role="group"]')!;
const barsOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-primitives-histogram-bars]')!;

runComponentSpec(defineComponentSpec({
  name: 'histogram',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: rootOf,

  render: [
    {
      name: 'renders role="img" with channel summary label and aria-hidden normalised bars',
      run: (t) => {
        const root = rootOf(t.el);
        const bars = barsOf(t.el);
        expect(root.getAttribute('role')).toBe('img');
        expect(root.getAttribute('aria-label')).toBe('Histogram, L');
        expect(root.getAttribute('data-channel')).toBe('l');
        expect(root.getAttribute('data-scale')).toBe('linear');
        expect(root.hasAttribute('data-empty')).toBe(false);

        expect(bars.getAttribute('aria-hidden')).toBe('true');
        const drawn = bars.querySelectorAll<HTMLElement>('[data-bar]');
        expect(drawn).toHaveLength(3);
        expect(drawn[0]!.style.height).toBe('0%');
        expect(drawn[1]!.style.height).toBe('50%');
        expect(drawn[2]!.style.height).toBe('100%');
      },
    },
    {
      name: 'reports "no data" for all-zero data and expands rgb composite to 3 primary channels',
      run: async (t) => {
        await t.user.click(t.el.querySelector<HTMLElement>('[data-empty-btn]')!);
        await t.settle();
        expect(rootOf(t.el).getAttribute('aria-label')).toBe('Histogram, L, no data');
        expect(rootOf(t.el).hasAttribute('data-empty')).toBe(true);

        await t.user.click(t.el.querySelector<HTMLElement>('[data-rgb-btn]')!);
        await t.settle();
        expect(rootOf(t.el).getAttribute('aria-label')).toBe('Histogram, RGB');
        expect(barsOf(t.el).querySelector('[data-channel="r"]')).toBeTruthy();
        expect(barsOf(t.el).querySelector('[data-channel="g"]')).toBeTruthy();
        expect(barsOf(t.el).querySelector('[data-channel="b"]')).toBeTruthy();
      },
    },
    {
      name: 'switches role to group when group is true',
      props: { group: true },
      run: (t) => {
        expect(t.el.querySelector('[role="group"]')).toBeTruthy();
        expect(t.el.querySelector('[role="img"]')).toBeNull();
      },
    },
    {
      name: 'preserves custom classes on root and bars in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(rootOf(t.el).classList.contains('custom-hist-root')).toBe(true);
        expect(barsOf(t.el).classList.contains('custom-hist-bars')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="img"');
      expect(html).toContain('aria-label="Histogram, L"');
      expect(html).toContain('data-channel="l"');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.el.querySelector<HTMLElement>('[data-log-btn]')!);
      await t.settle();
      expect(rootOf(t.el).getAttribute('data-scale')).toBe('log');
    },
  },

  agent: {
    kind: 'histogram',
    label: 'Histogram, L',
    state: {
      channel: 'l',
      scaleType: 'linear',
      hasData: true,
      empty: false,
      actions: [],
    },
    steps: [],
  },

  a11y: {
    states: [
      { name: 'default linear' },
      { name: 'empty all-zero', props: { initialData: [0, 0, 0] } },
      { name: 'group role', props: { group: true } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [],
  },
}));

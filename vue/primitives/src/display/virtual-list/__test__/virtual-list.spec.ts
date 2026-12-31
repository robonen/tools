import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const listOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[role="list"]')!;
const itemsOf = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="listitem"]')];

runComponentSpec(defineComponentSpec({
  name: 'virtual-list',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: listOf,

  render: [
    {
      name: 'mounts only the visible window out of 2,000 items with ARIA setsize/posinset',
      run: (t) => {
        const rows = itemsOf(t.el);
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.length).toBeLessThan(25);
        expect(rows[0]!.getAttribute('aria-setsize')).toBe('2000');
        expect(rows[0]!.getAttribute('aria-posinset')).toBe('1');
      },
    },
  ],

  ssr: {
    afterHydrate: (t) => {
      expect(itemsOf(t.el).length).toBeGreaterThan(0);
      expect(itemsOf(t.el).length).toBeLessThan(25);
    },
  },

  agent: {
    kind: 'virtual-list',
    label: 'Log list',
    state: { count: 2000 },
    steps: [
      { action: 'scrollTo', args: [500], state: { count: 2000 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default 2,000 rows' },
    ],
    keyboard: [],
  },
}));

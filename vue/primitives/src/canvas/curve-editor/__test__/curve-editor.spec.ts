import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const pointsOf = (t: SpecContext) =>
  Array.from(t.el.querySelectorAll<HTMLElement>('[role="slider"]'));

runComponentSpec(defineComponentSpec({
  name: 'curve-editor',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-curve-editor-root]')!,

  render: [
    {
      name: 'renders role="group" curve plot, decorative SVG path/grid, and roving role="slider" anchors',
      run: (t) => {
        const pts = pointsOf(t);
        expect(pts).toHaveLength(3);
        expect(pts[0]!.tabIndex).toBe(0);
        expect(pts[1]!.tabIndex).toBe(-1);
        expect(pts[1]!.getAttribute('aria-valuenow')).toBe('0.4');
        expect(pts[1]!.getAttribute('aria-valuetext')).toBe('input 0.5, output 0.4');
        expect(pts[0]!.hasAttribute('data-endpoint')).toBe(true);
        expect(pts[1]!.hasAttribute('data-endpoint')).toBe(false);

        const path = t.el.querySelector<SVGPathElement>('[data-curve-editor-curve]')!;
        expect(path.getAttribute('aria-hidden')).toBe('true');
        expect(path.getAttribute('d')).toBeTruthy();
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on anchors and blocks edits',
      props: { disabled: true },
      run: async (t) => {
        const mid = pointsOf(t)[1]!;
        expect(mid.tabIndex).toBe(-1);
        expect(mid.getAttribute('aria-disabled')).toBe('true');

        mid.focus();
        await t.user.keyboard('{ArrowUp}');
        await t.settle();
        expect(mid.getAttribute('aria-valuenow')).toBe('0.4');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-curve-root')).toBe(true);
        expect(t.el.querySelector('[data-curve-editor-grid]')?.classList.contains('mine-curve-grid')).toBe(true);
        expect(t.el.querySelector('[data-curve-editor-curve]')?.classList.contains('mine-curve-path')).toBe(true);
        expect(pointsOf(t)[0]!.classList.contains('mine-curve-point')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-curve-editor-root');
      expect(html).toContain('input 0.5, output 0.4');
      expect(html).toContain('data-curve-editor-curve');
    },
    afterHydrate: async (t) => {
      const mid = pointsOf(t)[1]!;
      mid.focus();
      await t.user.keyboard('{ArrowUp}');
      await t.settle();
      expect(mid.getAttribute('aria-valuenow')).toBe('0.5');
    },
  },

  agent: {
    kind: 'curve-editor',
    label: 'Tone curve',
    state: {
      channel: 'value',
      interpolation: 'monotone',
      anchorCount: 3,
    },
    steps: [
      { action: 'updateAnchor', args: ['p1', { y: 0.75 }], state: { anchorCount: 3 } },
      { action: 'addAnchor', args: [0.25, 0.2], state: { anchorCount: 4 } },
      { action: 'removeAnchor', args: ['p1'], state: { anchorCount: 3 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default monotone' },
      { name: 'bezier', props: { interpolation: 'bezier' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys nudge anchor (x locked on endpoints, monotonicX clamped), Enter inserts midpoint, Delete removes interior only',
        run: async (t) => {
          const first = pointsOf(t)[0]!;
          first.focus();
          // Endpoint x is locked, Delete is blocked on endpoint
          await t.user.keyboard('{ArrowRight}');
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(pointsOf(t)).toHaveLength(3);

          const mid = pointsOf(t)[1]!;
          mid.focus();
          await t.user.keyboard('{ArrowUp}');
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.00:0.00|0.60:0.50|1.00:1.00');

          // Enter adds midpoint between 0.6 and 1.0 (0.8) -> 4 anchors
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(pointsOf(t)).toHaveLength(4);

          // Active focus moved to new interior anchor -> Delete removes it -> back to 3
          const active = t.el.querySelector<HTMLElement>('[role="slider"][data-active]')!;
          active.focus();
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(pointsOf(t)).toHaveLength(3);
        },
      },
    ],
  },
}));

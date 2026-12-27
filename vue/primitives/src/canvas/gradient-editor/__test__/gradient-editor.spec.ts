import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const stopsOf = (t: SpecContext) =>
  Array.from(t.el.querySelectorAll<HTMLElement>('[role="slider"]'));
const trackOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-gradient-editor-track]')!;

runComponentSpec(defineComponentSpec({
  name: 'gradient-editor',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-gradient-editor-root]')!,

  render: [
    {
      name: 'renders role="group" editor with roving role="slider" stops carrying color + position valuetext',
      run: (t) => {
        const stops = stopsOf(t);
        expect(stops).toHaveLength(2);
        expect(stops[0]!.getAttribute('aria-label')).toBe('Stop 1 of 2');
        expect(stops[0]!.getAttribute('aria-valuemin')).toBe('0');
        expect(stops[0]!.getAttribute('aria-valuemax')).toBe('1');
        expect(stops[0]!.getAttribute('aria-valuenow')).toBe('0.2');
        expect(stops[0]!.getAttribute('aria-valuetext')).toBe('#ff0000 at 20%');
        expect(stops[0]!.hasAttribute('data-selected')).toBe(true);
        expect(stops[0]!.tabIndex).toBe(0);
        expect(stops[1]!.tabIndex).toBe(-1);
        expect(t.el.querySelector('[data-css]')!.textContent)
          .toBe('linear-gradient(90deg, #ff0000 20%, #0000ff 80%)');
      },
    },
    {
      name: 'clicking the track adds a stop with neighbour-interpolated color',
      run: async (t) => {
        const track = trackOf(t);
        const rect = track.getBoundingClientRect();

        track.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.5,
          clientY: rect.top + 10,
        }));
        await t.settle();

        expect(stopsOf(t)).toHaveLength(3);
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on stops and ignores input',
      props: { disabled: true },
      run: async (t) => {
        const stop = stopsOf(t)[0]!;
        expect(stop.tabIndex).toBe(-1);
        expect(stop.getAttribute('aria-disabled')).toBe('true');

        stop.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(stop.getAttribute('aria-valuenow')).toBe('0.2');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-grad-root')).toBe(true);
        expect(trackOf(t).classList.contains('mine-grad-track')).toBe(true);
        expect(t.el.querySelector('[data-gradient-editor-stops]')?.classList.contains('mine-grad-stops')).toBe(true);
        expect(stopsOf(t)[0]!.classList.contains('mine-grad-stop')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-gradient-editor-root');
      expect(html).toContain('#ff0000 at 20%');
      expect(html).toContain('linear-gradient(90deg, #ff0000 20%, #0000ff 80%)');
    },
    afterHydrate: async (t) => {
      const first = stopsOf(t)[0]!;
      first.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(first.getAttribute('aria-valuenow')).toBe('0.25');
    },
  },

  agent: {
    kind: 'gradient-editor',
    label: 'Fill gradient',
    state: {
      type: 'linear',
      angle: 90,
      selectedId: 'a',
      stopCount: 2,
    },
    steps: [
      { action: 'addStop', args: [0.5, '#00ff00'], state: { stopCount: 3 } },
      { action: 'moveStop', args: ['a', 0.1], state: { stopCount: 3 } },
      { action: 'setAngle', args: [135], state: { angle: 135 } },
      { action: 'removeStop', args: ['b'], state: { stopCount: 2 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default linear' },
      { name: 'radial', props: { type: 'radial' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys move stop, Shift+Arrow uses largeStep, Enter on track adds center stop, Delete removes down to minStops',
        run: async (t) => {
          const first = stopsOf(t)[0]!;
          first.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(first.getAttribute('aria-valuenow')).toBe('0.25');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          await t.settle();
          expect(first.getAttribute('aria-valuenow')).toBe('0.45');

          // Delete blocked at minStops=2
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(stopsOf(t)).toHaveLength(2);

          // Enter on focused track adds stop at 0.5 -> count 3
          const track = trackOf(t);
          track.focus();
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(stopsOf(t)).toHaveLength(3);

          // Now Delete removes the newly selected stop -> back to 2
          const selected = t.el.querySelector<HTMLElement>('[role="slider"][data-selected]')!;
          selected.focus();
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(stopsOf(t)).toHaveLength(2);
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight',
        props: { dir: 'rtl' },
        run: async (t) => {
          const first = stopsOf(t)[0]!;
          first.focus();
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(first.getAttribute('aria-valuenow')).toBe('0.25');
        },
      },
    ],
  },
}));

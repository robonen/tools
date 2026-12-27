import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const slidersOf = (t: SpecContext) =>
  Array.from(t.el.querySelectorAll<HTMLElement>('[data-keyframe-track-keyframe]'));

runComponentSpec(defineComponentSpec({
  name: 'keyframe-track',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-keyframe-track-root]')!,

  render: [
    {
      name: 'renders role="group" keyframe track, role="slider" keyframes with time + property valuetext, and decorative segment',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('group');
        expect(t.target.getAttribute('aria-roledescription')).toBe('keyframe track');
        expect(t.target.getAttribute('aria-label')).toBe('opacity keyframes');

        const kfs = slidersOf(t);
        expect(kfs).toHaveLength(2);
        expect(kfs[0]!.tabIndex).toBe(0);
        expect(kfs[1]!.tabIndex).toBe(-1);
        expect(kfs[0]!.getAttribute('aria-valuenow')).toBe('0');
        expect(kfs[1]!.getAttribute('aria-valuenow')).toBe('1');
        expect(kfs[0]!.getAttribute('aria-valuetext')).toContain('opacity 0');
        expect(kfs[1]!.getAttribute('aria-valuetext')).toContain('opacity 1');
        expect(kfs[0]!.getAttribute('aria-orientation')).toBe('horizontal');

        expect(t.el.querySelectorAll('[data-segment]')).toHaveLength(1);
        expect(t.el.querySelector('[data-mid-sample]')!.textContent).toBe('0.500');
      },
    },
    {
      name: 'mounts embedded bezier easing editor only when a keyframe with a following segment is selected',
      props: { defaultSelectedId: 'a' },
      run: (t) => {
        expect(t.el.querySelector('[data-easing-editor]')).toBeTruthy();
        expect(t.el.querySelector('[data-interpolation="bezier"]')).toBeTruthy();
      },
    },
    {
      name: 'renders no easing editor when the last keyframe is selected',
      props: { defaultSelectedId: 'b' },
      run: (t) => {
        expect(t.el.querySelector('[data-easing-editor]')).toBeNull();
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on keyframes and blocks edits',
      props: { disabled: true },
      run: async (t) => {
        const first = slidersOf(t)[0]!;
        expect(first.tabIndex).toBe(-1);
        expect(first.getAttribute('aria-disabled')).toBe('true');

        first.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(first.getAttribute('aria-valuenow')).toBe('0');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      props: { defaultSelectedId: 'a' },
      run: (t) => {
        expect(t.target.classList.contains('mine-kt-root')).toBe(true);
        expect(t.el.querySelector('[data-segment]')?.classList.contains('mine-kt-segment')).toBe(true);
        expect(slidersOf(t)[0]!.classList.contains('mine-kt-keyframe')).toBe(true);
        expect(t.el.querySelector('[data-easing-editor]')?.classList.contains('mine-kt-easing')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-keyframe-track-root');
      expect(html).toContain('opacity keyframes');
      expect(html).toContain('opacity 1');
    },
    afterHydrate: async (t) => {
      const first = slidersOf(t)[0]!;
      first.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(Number(first.getAttribute('aria-valuenow'))).toBeCloseTo(1 / 30, 5);
    },
  },

  agent: {
    kind: 'keyframe-track',
    label: 'opacity keyframes',
    state: {
      property: 'opacity',
      selectedId: null,
      keyframeCount: 2,
      duration: 1,
      valueAxis: false,
    },
    steps: [
      { action: 'select', args: ['a'], state: { selectedId: 'a' } },
      { action: 'addKeyframe', args: [0.5, 0.75], state: { keyframeCount: 3 } },
      { action: 'setEasing', args: ['a', 0.42, 0, 0.58, 1], state: { keyframeCount: 3 } },
      { action: 'removeKeyframe', args: ['b'], state: { keyframeCount: 2 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default horizontal' },
      { name: 'valueAxis vertical', props: { valueAxis: true } },
      { name: 'with easing editor open', props: { defaultSelectedId: 'a' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'ArrowRight/Left nudge time with neighbour clamping, Home/End jump to bounds, Delete removes keyframe',
        props: {
          defaultValue: [
            { id: 'a', time: 0, value: 0 },
            { id: 'b', time: 3 / 30, value: 1 },
          ],
          fps: 30,
          duration: 1,
        },
        run: async (t) => {
          const [first, second] = slidersOf(t);
          first!.focus();
          await t.settle();
          expect(first!.hasAttribute('data-selected')).toBe(true);

          // Push hard into second keyframe -> neighbour-clamped at 2/30s (one frame before 3/30s)
          for (let i = 0; i < 6; i++)
            await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(Number(first!.getAttribute('aria-valuenow'))).toBeCloseTo(2 / 30, 5);

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(Number(first!.getAttribute('aria-valuenow'))).toBe(0);

          second!.focus();
          await t.user.keyboard('{End}');
          await t.settle();
          expect(Number(second!.getAttribute('aria-valuenow'))).toBeCloseTo(1, 5);

          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(slidersOf(t)).toHaveLength(1);
        },
      },
      {
        name: 'ArrowUp/ArrowDown nudge value in valueAxis mode',
        props: { valueAxis: true, valueRange: [0, 1] },
        run: async (t) => {
          const first = slidersOf(t)[0]!;
          first.focus();
          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(Number(first.getAttribute('aria-valuenow'))).toBeCloseTo(0.01, 5);

          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          expect(Number(first.getAttribute('aria-valuenow'))).toBeCloseTo(0, 5);
        },
      },
    ],
  },
}));

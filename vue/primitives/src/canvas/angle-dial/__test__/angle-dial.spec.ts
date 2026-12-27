import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const dialOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.dial-box')!;

runComponentSpec(defineComponentSpec({
  name: 'angle-dial',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="slider"]')!,

  render: [
    {
      name: 'renders role="slider" thumb with degree aria-valuetext and omits aria-orientation',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('slider');
        expect(t.target.getAttribute('aria-label')).toBe('Angle');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('360');
        expect(t.target.getAttribute('aria-valuenow')).toBe('45');
        expect(t.target.getAttribute('aria-valuetext')).toBe('45°');
        expect(t.target.getAttribute('aria-orientation')).toBeNull();
        expect(t.target.tabIndex).toBe(0);
      },
    },
    {
      name: 'pointer press to right of center sets 90°, press at exact center is ignored, and pointerup commits',
      run: async (t) => {
        const dial = dialOf(t);
        const rect = dial.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;

        // Exact center press does not mutate angle
        dial.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: cx,
          clientY: cy,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: cx,
          clientY: cy,
        }));
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('45');

        // Right of center -> 90°
        dial.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 2,
          clientX: cx + 60,
          clientY: cy,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 2,
          clientX: cx + 60,
          clientY: cy,
        }));
        await t.settle();

        expect(t.target.getAttribute('aria-valuenow')).toBe('90');
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('90');
      },
    },
    {
      name: 'clamp mode bounds value at arc ends instead of wrapping across 0/360',
      props: { wrap: 'clamp', defaultValue: 355, step: 1, largeStep: 15 },
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{PageUp}');
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('360');

        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('360');
      },
    },
    {
      name: 'submits angle in native <form> and restores defaultValue on form.reset()',
      props: { name: 'rotation' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        expect(new FormData(form).get('rotation')).toBe('45');

        t.target.focus();
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(new FormData(form).get('rotation')).toBe('0');

        form.reset();
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('45');
      },
    },
    {
      name: 'disabled sets tabindex=-1, aria-disabled, and blocks input',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('45');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(dialOf(t).classList.contains('mine-dial')).toBe(true);
        expect(t.target.classList.contains('mine-thumb')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="slider"');
      expect(html).toContain('aria-valuenow="45"');
      expect(html).toContain('aria-valuetext="45°"');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.target.getAttribute('aria-valuenow')).toBe('50');
    },
  },

  agent: {
    kind: 'angle-dial',
    label: 'Angle',
    state: { value: 45, min: 0, max: 360, wrap: 'wrap' },
    steps: [
      { action: 'setValue', args: [180], state: { value: 180 } },
      { action: 'setValue', args: [270], state: { value: 270 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default wrap' },
      { name: 'clamp mode', props: { wrap: 'clamp' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys, Shift+Arrow, PageUp/PageDown, Home/End, and wrap seam crossing',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('50');

          await t.user.keyboard('{ArrowUp}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('55');

          await t.user.keyboard('{ArrowLeft}{ArrowDown}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('45');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('60');

          await t.user.keyboard('{Home}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0');

          // Wrap backward across 0/360 seam
          await t.user.keyboard('{PageDown}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('345');

          await t.user.keyboard('{End}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('355');
        },
      },
    ],
  },
}));

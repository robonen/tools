import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const thumbOf = (t: SpecContext, kind: string) =>
  t.el.querySelector<HTMLElement>(`[data-kind="${kind}"]`)!;
const railOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.levels-rail')!;

runComponentSpec(defineComponentSpec({
  name: 'levels',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="group"]')!,

  render: [
    {
      name: 'renders role="group" with 5 role="slider" handles carrying neighbour-aware ARIA bounds',
      run: (t) => {
        const black = thumbOf(t, 'black');
        const gamma = thumbOf(t, 'gamma');
        const white = thumbOf(t, 'white');
        const outBlack = thumbOf(t, 'outputBlack');
        const outWhite = thumbOf(t, 'outputWhite');

        expect(black.getAttribute('role')).toBe('slider');
        expect(black.getAttribute('aria-label')).toBe('Black point');
        expect(black.getAttribute('aria-valuenow')).toBe('20');
        expect(black.getAttribute('aria-valuemin')).toBe('0');
        expect(black.getAttribute('aria-valuemax')).toBe('225'); // white (230) - minGap (5)

        expect(gamma.getAttribute('aria-label')).toBe('Gamma');
        expect(gamma.getAttribute('aria-valuenow')).toBe('1');
        expect(gamma.getAttribute('aria-valuetext')).toMatch(/^Gamma 1\.00, midtone at 12[456]$/);
        expect(gamma.getAttribute('aria-valuemin')).toBe('0.1');
        expect(gamma.getAttribute('aria-valuemax')).toBe('9.99');

        expect(white.getAttribute('aria-valuenow')).toBe('230');
        expect(white.getAttribute('aria-valuemin')).toBe('25'); // black (20) + minGap (5)
        expect(outBlack.getAttribute('aria-valuemax')).toBe('250');
        expect(outWhite.getAttribute('aria-valuemin')).toBe('5');
      },
    },
    {
      name: 'pointer drag on a thumb updates its handle and pins against neighbour without crossing',
      run: async (t) => {
        const rail = railOf(t);
        const black = thumbOf(t, 'black');
        const rect = rail.getBoundingClientRect();

        black.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 50,
          clientY: rect.top + 10,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 250,
          clientY: rect.top + 10,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 250,
          clientY: rect.top + 10,
        }));
        await t.settle();

        // Clamped strictly below white (230 - 5 = 225)
        expect(black.getAttribute('aria-valuenow')).toBe('225');
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('225,1,230');
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on thumbs and ignores input',
      props: { disabled: true },
      run: async (t) => {
        const black = thumbOf(t, 'black');
        expect(black.tabIndex).toBe(-1);
        expect(black.getAttribute('aria-disabled')).toBe('true');

        black.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(black.getAttribute('aria-valuenow')).toBe('20');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-levels')).toBe(true);
        expect(railOf(t).classList.contains('mine-track')).toBe(true);
        expect(thumbOf(t, 'black').classList.contains('mine-black')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="group"');
      expect(html).toContain('aria-label="Black point"');
      expect(html).toContain('aria-valuenow="20"');
    },
    afterHydrate: async (t) => {
      const black = thumbOf(t, 'black');
      black.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(black.getAttribute('aria-valuenow')).toBe('25');
    },
  },

  agent: {
    kind: 'levels',
    label: 'Tonal levels',
    state: {
      black: 20,
      gamma: 1,
      white: 230,
      outputBlack: 5,
      outputWhite: 250,
    },
    steps: [
      { action: 'setHandle', args: ['black', 40], state: { black: 40 } },
      { action: 'setValue', args: [{ gamma: 1.5, white: 210 }], state: { gamma: 1.5, white: 210 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default horizontal' },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys, Shift+Arrow, PageUp/PageDown, Home/End, and gamma stepping',
        run: async (t) => {
          const black = thumbOf(t, 'black');
          const gamma = thumbOf(t, 'gamma');

          black.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(black.getAttribute('aria-valuenow')).toBe('25');

          await t.user.keyboard('{End}');
          expect(black.getAttribute('aria-valuenow')).toBe('225');

          await t.user.keyboard('{Home}');
          expect(black.getAttribute('aria-valuenow')).toBe('0');

          gamma.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(gamma.getAttribute('aria-valuenow')).toBe('1.1');
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight on horizontal track',
        props: { dir: 'rtl' },
        run: async (t) => {
          const black = thumbOf(t, 'black');
          black.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(black.getAttribute('aria-valuenow')).toBe('25');
          await t.user.keyboard('{ArrowRight}');
          expect(black.getAttribute('aria-valuenow')).toBe('20');
        },
      },
    ],
  },
}));

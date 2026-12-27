import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const boxOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.compare-box')!;
const afterOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('[data-primitives-compare-after]')!;

runComponentSpec(defineComponentSpec({
  name: 'compare-slider',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="slider"]')!,

  render: [
    {
      name: 'renders role="slider" handle with ARIA attributes and clips the after layer',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('slider');
        expect(t.target.getAttribute('aria-label')).toBe('Comparison position');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('100');
        expect(t.target.getAttribute('aria-valuenow')).toBe('40');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');
        expect(t.target.tabIndex).toBe(0);
        expect(afterOf(t).style.clipPath).toBe('inset(0% 60% 0% 0%)');
      },
    },
    {
      name: 'pointer drag on root updates reveal position and after clip-path',
      run: async (t) => {
        const box = boxOf(t);
        const rect = box.getBoundingClientRect();
        box.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.25,
          clientY: rect.top + rect.height / 2,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.25,
          clientY: rect.top + rect.height / 2,
        }));
        await t.settle();

        expect(t.target.getAttribute('aria-valuenow')).toBe('25');
        expect(afterOf(t).style.clipPath).toBe('inset(0% 75% 0% 0%)');
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('25');
      },
    },
    {
      name: 'inverted and vertical modes clip the matching edge',
      props: { inverted: true, defaultPosition: 30 },
      run: (t) => {
        expect(afterOf(t).style.clipPath).toBe('inset(0% 0% 0% 70%)');
      },
    },
    {
      name: 'submits position in native <form> and restores defaultPosition on form.reset()',
      props: { name: 'reveal' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        expect(new FormData(form).get('reveal')).toBe('40');

        t.target.focus();
        await t.user.keyboard('{End}');
        await t.settle();
        expect(new FormData(form).get('reveal')).toBe('100');

        form.reset();
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('40');
      },
    },
    {
      name: 'disabled sets tabindex=-1, aria-disabled, and ignores keyboard/pointer',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        const box = boxOf(t);
        const rect = box.getBoundingClientRect();
        box.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.8,
          clientY: rect.top + 10,
        }));
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('40');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(boxOf(t).classList.contains('mine-root')).toBe(true);
        expect(afterOf(t).classList.contains('mine-after')).toBe(true);
        expect(t.target.classList.contains('mine-handle')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="slider"');
      expect(html).toContain('aria-valuenow="40"');
      expect(html).toContain('inset(0% 60% 0% 0%)');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.target.getAttribute('aria-valuenow')).toBe('45');
    },
  },

  agent: {
    kind: 'compare-slider',
    label: 'Comparison position',
    state: { position: 40, value: 40, orientation: 'horizontal' },
    steps: [
      { action: 'setPosition', args: [75], state: { position: 75, value: 75 } },
      { action: 'setValue', args: [20], state: { position: 20, value: 20 } },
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
        name: 'Arrow keys, Shift+Arrow, PageUp/PageDown, and Home/End step and clamp position',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('45');

          await t.user.keyboard('{ArrowLeft}{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('35');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('45');

          await t.user.keyboard('{PageUp}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('55');

          await t.user.keyboard('{Home}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0');
          expect(afterOf(t).style.clipPath).toBe('inset(0% 100% 0% 0%)');

          await t.user.keyboard('{End}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('100');
          expect(afterOf(t).style.clipPath).toBe('inset(0%)');
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight on horizontal slider',
        props: { dir: 'rtl' },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('35');
          await t.user.keyboard('{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('40');
        },
      },
      {
        name: 'vertical orientation increases on ArrowDown and decreases on ArrowUp',
        props: { orientation: 'vertical' },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowDown}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('45');
          await t.user.keyboard('{ArrowUp}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('40');
        },
      },
    ],
  },
}));

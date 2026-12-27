import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const railOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.hue-rail')!;

function pointerDrag(el: HTMLElement, x0: number, x1: number) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x0, clientY: 10 }));
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: 10 }));
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: 10 }));
}

runComponentSpec(defineComponentSpec({
  name: 'hue-slider',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="slider"]')!,

  render: [
    {
      name: 'renders role="slider" thumb with hue ARIA attributes and CSS color variable',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('slider');
        expect(t.target.getAttribute('aria-label')).toBe('Hue');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('360');
        expect(t.target.getAttribute('aria-valuenow')).toBe('120');
        expect(t.target.getAttribute('aria-valuetext')).toBe('120°');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');
        expect(t.target.tabIndex).toBe(0);
        expect(railOf(t).style.getPropertyValue('--hue-slider-color')).toBe('rgb(0, 255, 0)');
      },
    },
    {
      name: 'drags along the rail to update hue and focuses the thumb',
      run: async (t) => {
        const rail = railOf(t);
        const rect = rail.getBoundingClientRect();
        pointerDrag(rail, rect.left + rect.width * 0.25, rect.left + rect.width * 0.5);
        await t.settle();

        expect(t.target.getAttribute('aria-valuenow')).toBe('180');
        expect(t.el.querySelector('output')!.textContent).toBe('180');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'preserves saturation, value, and alpha channels when changing hue',
      usages: ['component', 'template'],
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.el.querySelector('[data-emitted]')!.textContent).toBe('125,0.7,0.8,1');
      },
    },
    {
      name: 'submits hue in native <form> and restores defaultValue on form.reset()',
      props: { name: 'hue' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        expect(new FormData(form).get('hue')).toBe('120');

        t.target.focus();
        await t.user.keyboard('{End}');
        await t.settle();
        expect(new FormData(form).get('hue')).toBe('360');

        form.reset();
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('120');
        expect(new FormData(form).get('hue')).toBe('120');
      },
    },
    {
      name: 'disabled omits tabindex, marks aria-disabled, and ignores keyboard/pointer input',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.hasAttribute('tabindex')).toBe(false);
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        const rail = railOf(t);
        const rect = rail.getBoundingClientRect();
        pointerDrag(rail, rect.left + 10, rect.left + 150);
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('120');
      },
    },
    {
      name: 'vertical orientation positions thumb from bottom and sets aria-orientation="vertical"',
      props: { orientation: 'vertical', defaultValue: { h: 90, s: 1, v: 1, a: 1 } },
      run: (t) => {
        expect(t.target.getAttribute('aria-orientation')).toBe('vertical');
        expect(t.target.style.bottom).toBe('25%');
      },
    },
    {
      name: 'keeps user attributes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        expect(railOf(t).classList.contains('mine-rail')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="slider"');
      expect(html).toContain('aria-valuenow="120"');
      expect(html).toContain('aria-valuetext="120°"');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.target.getAttribute('aria-valuenow')).toBe('125');
    },
  },

  agent: {
    kind: 'hue-slider',
    label: 'Hue',
    state: { value: 120 },
    steps: [
      { action: 'setValue', args: [240], state: { value: 240 } },
      { action: 'setHue', args: [45], state: { value: 45 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys, Shift+Arrow, PageUp/PageDown, and Home/End step and clamp hue',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('125');

          await t.user.keyboard('{ArrowLeft}{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('115');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('165');

          await t.user.keyboard('{PageDown}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('115');

          await t.user.keyboard('{Home}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0');

          await t.user.keyboard('{End}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('360');
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight on horizontal rail',
        props: { dir: 'rtl' },
        run: async (t) => {
          expect(t.target.style.right).not.toBe('');
          t.target.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('125');
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('120');
        },
      },
    ],
  },
}));

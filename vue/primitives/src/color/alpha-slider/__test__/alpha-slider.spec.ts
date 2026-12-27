import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const railOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.alpha-rail')!;

function pointerDrag(el: HTMLElement, x0: number, x1: number) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x0, clientY: 10 }));
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: 10 }));
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: 10 }));
}

runComponentSpec(defineComponentSpec({
  name: 'alpha-slider',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="slider"]')!,

  render: [
    {
      name: 'renders role="slider" thumb with alpha ARIA attributes',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('slider');
        expect(t.target.getAttribute('aria-label')).toBe('Alpha');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('1');
        expect(t.target.getAttribute('aria-valuenow')).toBe('0.5');
        expect(t.target.getAttribute('aria-valuetext')).toBe('50%');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');
        expect(t.target.tabIndex).toBe(0);
      },
    },
    {
      name: 'drags along the rail to update alpha and focuses the thumb',
      run: async (t) => {
        const rail = railOf(t);
        const rect = rail.getBoundingClientRect();
        pointerDrag(rail, rect.left + rect.width * 0.25, rect.left + rect.width * 0.75);
        await t.settle();

        expect(t.target.getAttribute('aria-valuenow')).toBe('0.75');
        expect(t.target.getAttribute('aria-valuetext')).toBe('75%');
        expect(t.el.querySelector('output')!.textContent).toBe('0.75');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'preserves hue, saturation, and value channels when changing alpha',
      usages: ['component', 'template'],
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.el.querySelector('[data-emitted]')!.textContent).toBe('200,0.6,0.8,0.55');
      },
    },
    {
      name: 'submits alpha in native <form> and restores defaultValue on form.reset()',
      props: { name: 'opacity' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        expect(new FormData(form).get('opacity')).toBe('0.5');

        t.target.focus();
        await t.user.keyboard('{End}');
        await t.settle();
        expect(new FormData(form).get('opacity')).toBe('1');

        form.reset();
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('0.5');
        expect(new FormData(form).get('opacity')).toBe('0.5');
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
        pointerDrag(rail, rect.left + 10, rect.left + 160);
        await t.settle();
        expect(t.target.getAttribute('aria-valuenow')).toBe('0.5');
      },
    },
    {
      name: 'vertical orientation positions thumb from bottom and sets aria-orientation="vertical"',
      props: { orientation: 'vertical', defaultValue: { h: 200, s: 0.6, v: 0.8, a: 0.25 } },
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
      expect(html).toContain('aria-valuenow="0.5"');
      expect(html).toContain('aria-valuetext="50%"');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.target.getAttribute('aria-valuenow')).toBe('0.55');
    },
  },

  agent: {
    kind: 'alpha-slider',
    label: 'Alpha',
    state: { value: 0.5 },
    steps: [
      { action: 'setValue', args: [0.8], state: { value: 0.8 } },
      { action: 'setAlpha', args: [0.25], state: { value: 0.25 } },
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
        name: 'Arrow keys, Shift+Arrow, PageUp/PageDown, and Home/End step and clamp alpha',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.55');

          await t.user.keyboard('{ArrowLeft}{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.45');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.65');

          await t.user.keyboard('{PageDown}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.45');

          await t.user.keyboard('{Home}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0');

          await t.user.keyboard('{End}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('1');
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight on horizontal rail',
        props: { dir: 'rtl' },
        run: async (t) => {
          expect(t.target.style.right).not.toBe('');
          t.target.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.55');
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuenow')).toBe('0.5');
        },
      },
    ],
  },
}));

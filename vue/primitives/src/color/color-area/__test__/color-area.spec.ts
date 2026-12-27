import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const areaOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.area-surface')!;

function pointerDrag2D(el: HTMLElement, x0: number, y0: number, x1: number, y1: number) {
  el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x0, clientY: y0 }));
  el.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: y1 }));
  el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x1, clientY: y1 }));
}

runComponentSpec(defineComponentSpec({
  name: 'color-area',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[role="slider"]')!,

  render: [
    {
      name: 'renders 2D role="slider" thumb with two-axis aria-valuetext, position styles, and --color-area-hue',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('slider');
        expect(t.target.getAttribute('aria-label')).toBe('Saturation and brightness');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('100');
        expect(t.target.getAttribute('aria-valuenow')).toBe('80');
        expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 60%, Brightness 80%');
        expect(t.target.style.left).toBe('60%');
        expect(t.target.style.top).toBe('20%');
        expect(areaOf(t).style.getPropertyValue('--color-area-hue')).not.toBe('');
      },
    },
    {
      name: 'drags across 2D surface to update saturation & brightness and focuses the thumb',
      run: async (t) => {
        const surface = areaOf(t);
        const rect = surface.getBoundingClientRect();
        pointerDrag2D(
          surface,
          rect.left + rect.width * 0.5,
          rect.top + rect.height * 0.5,
          rect.left + rect.width * 0.25,
          rect.top + rect.height * 0.25,
        );
        await t.settle();

        expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 25%, Brightness 75%');
        expect(t.el.querySelector('output')!.textContent).toBe('200,25,75');
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'preserves hue when collapsing saturation to 0 and restoring back out',
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('200,0,80');

        await t.user.keyboard('{End}');
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('200,100,80');
      },
    },
    {
      name: 'submits #rrggbbaa in native <form> and restores defaultValue on form.reset()',
      props: { name: 'areaColor' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        const initialHex = new FormData(form).get('areaColor');
        expect(String(initialHex)).toMatch(/^#[0-9a-f]{8}$/i);

        t.target.focus();
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(new FormData(form).get('areaColor')).not.toBe(initialHex);

        form.reset();
        await t.settle();
        expect(new FormData(form).get('areaColor')).toBe(initialHex);
      },
    },
    {
      name: 'disabled omits tabindex, marks aria-disabled, and blocks pointer/keyboard changes',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.hasAttribute('tabindex')).toBe(false);
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        const surface = areaOf(t);
        const rect = surface.getBoundingClientRect();
        pointerDrag2D(surface, rect.left + 10, rect.top + 10, rect.left + 120, rect.top + 100);
        await t.settle();
        expect(t.el.querySelector('output')!.textContent).toBe('200,60,80');
      },
    },
    {
      name: 'keeps user attributes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        expect(areaOf(t).classList.contains('mine-area')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="slider"');
      expect(html).toContain('Saturation 60%, Brightness 80%');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 70%, Brightness 80%');
    },
  },

  agent: {
    kind: 'color-area',
    label: 'Saturation and brightness',
    state: { saturation: 0.6, value: 0.8, hue: 200 },
    steps: [
      { action: 'setValue', args: [0.4], state: { saturation: 0.6, value: 0.4 } },
      { action: 'setSaturation', args: [0.25], state: { saturation: 0.25, value: 0.4 } },
      { action: 'setSaturationValue', args: [0.75, 0.9], state: { saturation: 0.75, value: 0.9 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: '2D Arrow keys, Shift+Arrow, PageUp/PageDown, and Home/End control saturation and brightness',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 70%, Brightness 80%');

          await t.user.keyboard('{ArrowDown}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 70%, Brightness 70%');

          await t.user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 50%, Brightness 70%');

          await t.user.keyboard('{PageUp}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 50%, Brightness 90%');

          await t.user.keyboard('{Home}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 0%, Brightness 90%');

          await t.user.keyboard('{End}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 100%, Brightness 90%');
        },
      },
      {
        name: 'RTL flips horizontal saturation axis for both thumb position and ArrowLeft/ArrowRight',
        props: { dir: 'rtl' },
        run: async (t) => {
          expect(t.target.style.left).toBe('40%');
          t.target.focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(t.target.getAttribute('aria-valuetext')).toBe('Saturation 70%, Brightness 80%');
        },
      },
    ],
  },
}));

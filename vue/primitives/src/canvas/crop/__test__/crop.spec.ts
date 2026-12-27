import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const areaOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[role="group"]:not([data-crop-root])')!;
const handleOf = (t: SpecContext, pos: string) =>
  t.el.querySelector<HTMLButtonElement>(`[data-position="${pos}"]`)!;

runComponentSpec(defineComponentSpec({
  name: 'crop',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-crop-root]')!,

  render: [
    {
      name: 'renders CropArea role="group", 8 labelled handle buttons, rule-of-thirds grid, and 4 scrim rects',
      run: (t) => {
        const area = areaOf(t);
        expect(area).toBeTruthy();
        expect(area.tabIndex).toBe(0);
        expect(area.getAttribute('aria-label')).toBe('Crop region');

        const handles = t.el.querySelectorAll<HTMLButtonElement>('[data-position]');
        expect(handles).toHaveLength(8);
        for (const h of handles) {
          expect(h.tagName).toBe('BUTTON');
          expect(h.type).toBe('button');
          expect(h.getAttribute('aria-label')).toMatch(/^Resize /);
        }

        const grid = t.el.querySelector<HTMLElement>('[data-crop-grid]')!;
        expect(grid.getAttribute('aria-hidden')).toBe('true');
        expect(grid.querySelectorAll('[data-orientation="vertical"]')).toHaveLength(2);
        expect(grid.querySelectorAll('[data-orientation="horizontal"]')).toHaveLength(2);

        const overlay = t.el.querySelector<HTMLElement>('[data-crop-overlay]')!;
        expect(overlay.getAttribute('aria-hidden')).toBe('true');
        expect(overlay.querySelectorAll('[data-side]')).toHaveLength(4);
      },
    },
    {
      name: 'createOnEmpty draws a new crop region from empty state via pointer drag',
      props: { defaultValue: null },
      run: async (t) => {
        expect(t.target.hasAttribute('data-empty')).toBe(true);
        expect(t.el.querySelector('[data-position]')).toBeNull();

        const rect = t.target.getBoundingClientRect();
        t.target.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.25,
          clientY: rect.top + rect.height * 0.25,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.75,
          clientY: rect.top + rect.height * 0.75,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + rect.width * 0.75,
          clientY: rect.top + rect.height * 0.75,
        }));
        await t.settle();

        expect(t.target.hasAttribute('data-empty')).toBe(false);
        expect(areaOf(t)).toBeTruthy();
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.25,0.50,0.50');
      },
    },
    {
      name: 'disabled disables handles and blocks keyboard interaction',
      props: { disabled: true },
      run: async (t) => {
        const area = areaOf(t);
        const right = handleOf(t, 'right');
        expect(area.getAttribute('aria-disabled')).toBe('true');
        expect(area.tabIndex).toBe(-1);
        expect(right.disabled).toBe(true);

        area.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-crop-root')).toBe(true);
        expect(areaOf(t).classList.contains('mine-crop-area')).toBe(true);
        expect(t.el.querySelector('[data-crop-overlay]')?.classList.contains('mine-crop-overlay')).toBe(true);
        expect(t.el.querySelector('[data-crop-grid]')?.classList.contains('mine-crop-grid')).toBe(true);
        expect(handleOf(t, 'right').classList.contains('mine-crop-handle')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-label="Crop region"');
      expect(html).toContain('aria-label="Resize right"');
      expect(html).toContain('data-crop-grid');
    },
    afterHydrate: async (t) => {
      const area = areaOf(t);
      area.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.20,0.40,0.40');
    },
  },

  agent: {
    kind: 'crop',
    label: 'Crop region',
    state: {
      rect: { x: 0.2, y: 0.2, width: 0.4, height: 0.4 },
      empty: false,
      units: 'normalized',
      aspectRatio: null,
    },
    steps: [
      {
        action: 'setRect',
        args: [{ x: 0.1, y: 0.15, width: 0.5, height: 0.5 }],
        state: { rect: { x: 0.1, y: 0.15, width: 0.5, height: 0.5 }, empty: false },
      },
      {
        action: 'clear',
        state: { rect: null, empty: true },
      },
      {
        action: 'setValue',
        args: [{ x: 0.25, y: 0.25, width: 0.5, height: 0.5 }],
        state: { rect: { x: 0.25, y: 0.25, width: 0.5, height: 0.5 }, empty: false },
      },
    ],
  },

  a11y: {
    states: [
      { name: 'default selection' },
      { name: 'empty selection', props: { defaultValue: null } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys move CropArea, Shift+Arrow uses large step, and CropHandle resizes with opposite edge fixed',
        run: async (t) => {
          const area = areaOf(t);
          area.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.20,0.40,0.40');

          await t.user.keyboard('{Shift>}{ArrowDown}{/Shift}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.30,0.40,0.40');

          const right = handleOf(t, 'right');
          right.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.30,0.45,0.40');
        },
      },
      {
        name: 'RTL mirrors horizontal ArrowLeft and ArrowRight',
        props: { dir: 'rtl' },
        run: async (t) => {
          const area = areaOf(t);
          area.focus();
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('0.25,0.20,0.40,0.40');
        },
      },
    ],
  },
}));

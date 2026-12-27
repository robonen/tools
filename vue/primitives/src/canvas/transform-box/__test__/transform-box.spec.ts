import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const handleOf = (t: SpecContext, pos: string) =>
  t.el.querySelector<HTMLButtonElement>(`[data-position="${pos}"]`)!;
const rotateOf = (t: SpecContext) =>
  t.el.querySelector<HTMLButtonElement>('[data-transform-box-rotate]')!;

runComponentSpec(defineComponentSpec({
  name: 'transform-box',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-transform-box-root]')!,

  render: [
    {
      name: 'renders role="group" box, 8 scale handles, rotate handle, and live status announcer',
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('group');
        expect(t.target.getAttribute('aria-label')).toBe('Layer transform');
        expect(t.target.getAttribute('data-selected')).toBe('');
        expect(t.target.tabIndex).toBe(0);

        const handles = t.el.querySelectorAll<HTMLButtonElement>('[data-position]');
        expect(handles).toHaveLength(8);
        for (const h of handles) {
          expect(h.tagName).toBe('BUTTON');
          expect(h.type).toBe('button');
          expect(h.getAttribute('aria-label')).toBe(`Resize ${h.getAttribute('data-position')}`);
        }

        const rot = rotateOf(t);
        expect(rot.tagName).toBe('BUTTON');
        expect(rot.getAttribute('aria-label')).toBe('Rotate');

        const status = t.el.querySelector<HTMLElement>('[role="status"]')!;
        expect(status.getAttribute('aria-live')).toBe('polite');
        expect(status.textContent).toContain('width 100');
        expect(status.textContent).toContain('height 80');
      },
    },
    {
      name: 'pointer drag on right scale handle widens the box with left edge anchored',
      run: async (t) => {
        const right = handleOf(t, 'right');
        const rect = right.getBoundingClientRect();

        right.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 4,
          clientY: rect.top + 4,
        }));
        await t.settle();
        globalThis.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 34,
          clientY: rect.top + 4,
        }));
        await t.settle();
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 34,
          clientY: rect.top + 4,
        }));
        await t.settle();

        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('10,20,130,80,0');
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on box and handles and blocks input',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');
        expect(handleOf(t, 'right').tabIndex).toBe(-1);

        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.el.querySelector('[data-committed]')!.textContent).toBe('');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-box')).toBe(true);
        expect(handleOf(t, 'right').classList.contains('mine-handle')).toBe(true);
        expect(rotateOf(t).classList.contains('mine-rotate')).toBe(true);
        expect(t.el.querySelector('[role="status"]')?.classList.contains('mine-status')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('aria-label="Layer transform"');
      expect(html).toContain('aria-label="Resize right"');
      expect(html).toContain('aria-label="Rotate"');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,20,100,80,0');
    },
  },

  agent: {
    kind: 'transform-box',
    label: 'Layer transform',
    state: {
      x: 10,
      y: 20,
      width: 100,
      height: 80,
      rotation: 0,
      selected: true,
    },
    steps: [
      { action: 'moveBy', args: [15, -5], state: { x: 25, y: 15 } },
      { action: 'rotateBy', args: [45], state: { rotation: 45 } },
      { action: 'setValue', args: [{ width: 140, height: 90 }], state: { width: 140, height: 90 } },
      { action: 'setSelected', args: [false], state: { selected: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'default selected' },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys move body, scale handle resizes edge, and rotate handle rotates with Shift snap',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,20,100,80,0');

          await t.user.keyboard('{Shift>}{ArrowDown}{/Shift}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,40,100,80,0');

          const right = handleOf(t, 'right');
          right.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,40,104,80,0');

          const rot = rotateOf(t);
          rot.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,40,104,80,5');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,40,104,80,20');
        },
      },
      {
        name: 'RTL reverses body horizontal ArrowLeft and ArrowRight',
        props: { dir: 'rtl' },
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(t.el.querySelector('[data-committed]')!.textContent).toBe('14,20,100,80,0');
        },
      },
    ],
  },
}));

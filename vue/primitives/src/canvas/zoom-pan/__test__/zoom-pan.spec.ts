import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const surfaceOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-viewport-surface]')!;
const contentOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-viewport-content]')!;

runComponentSpec(defineComponentSpec({
  name: 'zoom-pan',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-viewport-surface]')!,

  render: [
    {
      name: 'renders clipping surface with role="application" and transformed content layer',
      run: async (t) => {
        await t.settle();
        const surface = surfaceOf(t);
        const content = contentOf(t);

        expect(surface.style.overflow).toBe('hidden');
        expect(surface.style.touchAction).toBe('none');
        expect(surface.getAttribute('role')).toBe('application');
        expect(surface.getAttribute('aria-label')).toBe('Photo viewport');
        expect(surface.tabIndex).toBe(0);
        expect(surface.getAttribute('data-measured')).toBe('');

        expect(content.style.transform).toContain('translate(0px, 0px)');
        expect(content.style.transform).toContain('scale(1)');
      },
    },
    {
      name: 'pointer drag pans the content layer',
      run: async (t) => {
        await t.settle();
        const surface = surfaceOf(t);
        const content = contentOf(t);
        const rect = surface.getBoundingClientRect();

        surface.dispatchEvent(new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 100,
          clientY: rect.top + 100,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 150,
          clientY: rect.top + 130,
        }));
        globalThis.dispatchEvent(new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          button: 0,
          pointerId: 1,
          clientX: rect.left + 150,
          clientY: rect.top + 130,
        }));
        await t.settle();

        expect(content.style.transform).toContain('translate(50px, 30px)');
      },
    },
    {
      name: 'disabled sets tabindex=-1 and blocks keyboard pan/zoom',
      props: { disabled: true },
      run: async (t) => {
        const surface = surfaceOf(t);
        const content = contentOf(t);
        expect(surface.tabIndex).toBe(-1);

        surface.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(content.style.transform).toContain('translate(0px, 0px)');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        const root = t.el.querySelector<HTMLElement>('[data-viewport-root]')!;
        expect(root.classList.contains('mine-root')).toBe(true);
        expect(surfaceOf(t).classList.contains('mine-surface')).toBe(true);
        expect(contentOf(t).classList.contains('mine-content')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-viewport-root');
      expect(html).toContain('data-viewport-surface');
      expect(html).toContain('data-viewport-content');
    },
    afterHydrate: async (t) => {
      const surface = surfaceOf(t);
      surface.focus();
      await t.user.keyboard('+');
      await t.settle();
      expect(contentOf(t).style.transform).not.toContain('scale(1)');
    },
  },

  agent: {
    kind: 'zoom-pan',
    label: 'Photo viewport',
    state: {
      x: 0,
      y: 0,
      zoom: 1,
      minZoom: 0.5,
      maxZoom: 4,
      axis: 'xy',
    },
    steps: [
      { action: 'setViewport', args: [{ x: 0, y: 0, zoom: 2 }], state: { x: 0, y: 0, zoom: 2 } },
      { action: 'panBy', args: [30, -15], state: { x: 30, y: -15, zoom: 2 } },
      { action: 'reset', state: { x: 0, y: 0, zoom: 1 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'disabled', props: { disabled: true } },
      { name: 'keyboard disabled', props: { disableKeyboard: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys pan, +/- zoom, 0 resets zoom to 100%, and Home resets viewport',
        run: async (t) => {
          await t.settle();
          const surface = surfaceOf(t);
          const content = contentOf(t);

          surface.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(content.style.transform).not.toContain('translate(0px, 0px)');

          await t.user.keyboard('+');
          await t.settle();
          expect(content.style.transform).not.toContain('scale(1)');

          await t.user.keyboard('0');
          await t.settle();
          expect(content.style.transform).toContain('scale(1)');

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(content.style.transform).toContain('translate(0px, 0px)');
          expect(content.style.transform).toContain('scale(1)');
        },
      },
    ],
  },
}));

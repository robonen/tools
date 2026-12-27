import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const paneOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-canvas-stage-pane]')!;
const contentOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-canvas-stage-content]')!;

runComponentSpec(defineComponentSpec({
  name: 'canvas-stage',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-canvas-stage-root]')!,

  render: [
    {
      name: 'renders role="application" zoomable canvas composing pane, transformed content, and zoom indicator',
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('role')).toBe('application');
        expect(t.target.getAttribute('aria-roledescription')).toBe('zoomable canvas');
        expect(t.target.getAttribute('aria-label')).toBe('Photo stage');
        expect(t.target.tabIndex).toBe(0);

        const pane = paneOf(t);
        expect(pane.style.overflow).toBe('hidden');
        expect(pane.style.touchAction).toBe('none');
        expect(pane.getAttribute('role')).toBeNull();

        const content = contentOf(t);
        expect(content.style.transformOrigin).toBe('0px 0px');
        expect(content.querySelector('[data-child]')).toBeTruthy();
        expect(t.el.querySelector('[data-percent]')?.textContent).toBe('100%');
      },
    },
    {
      name: 'disableKeyboardA11y downgrades root role to group',
      props: { disableKeyboardA11y: true },
      run: (t) => {
        expect(t.target.getAttribute('role')).toBe('group');
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled and blocks keyboard shortcuts',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.tabIndex).toBe(-1);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        t.target.focus();
        await t.user.keyboard('+');
        await t.settle();
        expect(t.el.querySelector('[data-percent]')?.textContent).toBe('100%');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine-stage')).toBe(true);
        expect(paneOf(t).classList.contains('mine-pane')).toBe(true);
        expect(contentOf(t).classList.contains('mine-content')).toBe(true);
        expect(t.el.querySelector('[data-canvas-stage-zoom-indicator]')?.classList.contains('mine-indicator')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-canvas-stage-root');
      expect(html).toContain('aria-roledescription="zoomable canvas"');
      expect(html).toContain('100%');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('+');
      await t.settle();
      expect(t.el.querySelector('[data-percent]')?.textContent).toBe('120%');
    },
  },

  agent: {
    kind: 'canvas-stage',
    label: 'Photo stage',
    state: {
      x: 0,
      y: 0,
      zoom: 1,
      contentWidth: 320,
      contentHeight: 240,
    },
    steps: [
      { action: 'zoomTo', args: [2], state: { zoom: 2 } },
      { action: 'zoomToActual', state: { zoom: 1 } },
      { action: 'reset', state: { x: 0, y: 0, zoom: 1 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'disabled', props: { disabled: true } },
      { name: 'keyboard a11y disabled', props: { disableKeyboardA11y: true } },
    ],
    keyboard: [
      {
        name: 'Arrow keys pan by panStep (Shift multiplies ×5), +/- zoom, 0 sets 1:1, 1 fits view, 2 fills',
        props: { contentWidth: 800, contentHeight: 200, fitPadding: 0.1 },
        run: async (t) => {
          await t.settle();
          const content = contentOf(t);

          t.target.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(content.style.transform).toContain('translate(-40px, 0px)');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          await t.settle();
          expect(content.style.transform).toContain('translate(-240px, 0px)');

          await t.user.keyboard('1');
          await t.settle();
          const fitPct = Number.parseInt(t.el.querySelector('[data-percent]')!.textContent!, 10);
          expect(fitPct).toBeLessThan(100);

          await t.user.keyboard('2');
          await t.settle();
          const fillPct = Number.parseInt(t.el.querySelector('[data-percent]')!.textContent!, 10);
          expect(fillPct).toBeGreaterThan(fitPct);

          await t.user.keyboard('0');
          await t.settle();
          expect(t.el.querySelector('[data-percent]')?.textContent).toBe('100%');
        },
      },
    ],
  },
}));

import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const rootOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.sa-root')!;
const viewportOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-scroll-area-viewport]')!;
const contentOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-scroll-area-content]')!;
const barYOf = (el: HTMLElement) =>
  el.querySelector<HTMLElement>('[role="scrollbar"][data-orientation="vertical"]')!;
const barXOf = (el: HTMLElement) =>
  el.querySelector<HTMLElement>('[role="scrollbar"][data-orientation="horizontal"]')!;
const cornerOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-scroll-area-corner]');

runComponentSpec(defineComponentSpec({
  name: 'scroll-area',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: viewportOf,
  hover: true,

  render: [
    {
      name: 'renders focusable viewport with hidden native scrollbars, ARIA scrollbars, sized thumbs, and measured corner',
      run: async (t) => {
        await t.settle();
        const root = rootOf(t.el);
        const vp = viewportOf(t.el);
        const barY = barYOf(t.el);
        const barX = barXOf(t.el);
        const corner = cornerOf(t.el);

        expect(document.getElementById('primitives-scroll-area-viewport-style')?.textContent).toContain('-webkit-scrollbar');
        expect(vp.getAttribute('tabindex')).toBe('0');
        expect(barY.getAttribute('aria-controls')).toBe(vp.id);
        expect(barX.getAttribute('aria-controls')).toBe(vp.id);
        expect(barY.getAttribute('aria-valuemin')).toBe('0');
        expect(barY.getAttribute('aria-valuemax')).toBe('100');
        expect(barY.getAttribute('aria-valuenow')).toBe('0');
        expect(barY.getAttribute('tabindex')).toBe('0');
        expect(barY.hasAttribute('aria-disabled')).toBe(false);

        expect(barY.style.getPropertyValue('--scroll-area-thumb-height')).not.toBe('');
        expect(barX.style.getPropertyValue('--scroll-area-thumb-width')).not.toBe('');

        const thumbY = barY.querySelector<HTMLElement>('[data-scroll-area-thumb]');
        expect(thumbY).not.toBeNull();
        expect(thumbY!.getAttribute('data-state')).toBe('visible');
        expect(thumbY!.getBoundingClientRect().height).toBeGreaterThanOrEqual(18);

        expect(corner).not.toBeNull();
        expect(root.style.getPropertyValue('--scroll-area-corner-width')).toBe('12px');
        expect(root.style.getPropertyValue('--scroll-area-corner-height')).toBe('12px');
      },
    },
    {
      name: 'updates aria-valuenow and thumb translate3d on scroll and resets via scrollTopLeft',
      run: async (t) => {
        await t.settle();
        const barY = barYOf(t.el);
        const thumbY = barY.querySelector<HTMLElement>('[data-scroll-area-thumb]')!;

        await t.user.click(t.el.querySelector<HTMLElement>('[data-jump]')!);
        await t.settle();

        expect(Number(barY.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
        expect(thumbY.style.transform).toMatch(/^translate3d\(0(?:px)?, [1-9]/);

        await t.user.click(t.el.querySelector<HTMLElement>('[data-reset]')!);
        await t.settle();

        expect(barY.getAttribute('aria-valuenow')).toBe('0');
      },
    },
    {
      name: 'omits fit-content/table wrapper style in vertical-only mode and flips track side in RTL',
      props: { verticalOnly: true, dir: 'rtl' },
      run: async (t) => {
        await t.settle();
        const content = contentOf(t.el);
        const barY = barYOf(t.el);

        expect(content.style.minWidth).toBe('');
        expect(content.style.display).toBe('');
        expect(barY.style.left).toBe('0px');
        expect(barY.style.right).toBe('');
        expect(cornerOf(t.el)).toBeNull();
      },
    },
    {
      name: 'preserves custom classes on root, viewport, scrollbars, thumbs, and corner in as="template"',
      usages: ['template'],
      run: async (t) => {
        await t.settle();
        expect(rootOf(t.el).classList.contains('custom-sa-root')).toBe(true);
        expect(viewportOf(t.el).classList.contains('custom-sa-viewport')).toBe(true);
        expect(barYOf(t.el).classList.contains('custom-sa-bar-y')).toBe(true);
        expect(barXOf(t.el).classList.contains('custom-sa-bar-x')).toBe(true);
        expect(barYOf(t.el).querySelector('.custom-sa-thumb-y')).not.toBeNull();
        expect(barXOf(t.el).querySelector('.custom-sa-thumb-x')).not.toBeNull();
        expect(cornerOf(t.el)?.classList.contains('custom-sa-corner')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-scroll-area-viewport');
      expect(html).toContain('role="scrollbar"');
      expect(html).toContain('aria-controls="');
      expect(html).toContain('dir="ltr"');
    },
    afterHydrate: async (t) => {
      await t.settle();
      const barY = barYOf(t.el);
      barY.focus();
      await t.user.keyboard('{PageDown}');
      await t.settle();
      expect(Number(barY.getAttribute('aria-valuenow'))).toBeGreaterThan(0);
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'both axes (always, LTR)' },
      { name: 'vertical-only (auto, LTR)', props: { verticalOnly: true, type: 'auto' } },
      { name: 'both axes (always, RTL)', props: { dir: 'rtl' } },
      { name: 'non-overflowing content (disabled scrollbar)', props: { shortContent: true } },
    ],
    keyboard: [
      {
        name: 'vertical scrollbar supports ArrowDown, PageDown, End, ArrowUp, and Home',
        run: async (t) => {
          await t.settle();
          const barY = barYOf(t.el);
          barY.focus();

          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          const afterStep = Number(barY.getAttribute('aria-valuenow'));
          expect(afterStep).toBeGreaterThan(0);

          await t.user.keyboard('{PageDown}');
          await t.settle();
          const afterPage = Number(barY.getAttribute('aria-valuenow'));
          expect(afterPage).toBeGreaterThan(afterStep);

          await t.user.keyboard('{End}');
          await t.settle();
          expect(barY.getAttribute('aria-valuenow')).toBe('100');

          await t.user.keyboard('{ArrowUp}');
          await t.settle();
          expect(Number(barY.getAttribute('aria-valuenow'))).toBeLessThan(100);

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(barY.getAttribute('aria-valuenow')).toBe('0');
        },
      },
      {
        name: 'horizontal scrollbar reverses ArrowLeft/ArrowRight in RTL and tracks negative scrollLeft',
        props: { dir: 'rtl' },
        run: async (t) => {
          await t.settle();
          const vp = viewportOf(t.el);
          const barX = barXOf(t.el);
          barX.focus();

          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(vp.scrollLeft).toBeLessThan(0);
          expect(Number(barX.getAttribute('aria-valuenow'))).toBeGreaterThan(0);

          await t.user.keyboard('{End}');
          await t.settle();
          expect(barX.getAttribute('aria-valuenow')).toBe('100');

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(vp.scrollLeft).toBe(0);
          expect(barX.getAttribute('aria-valuenow')).toBe('0');
        },
      },
    ],
  },
}));

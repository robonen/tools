import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const productsTrigOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.trig-products')!;
const resourcesTrigOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.trig-resources')!;
const pricingLinkOf = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('.link-pricing')!;
const productsPanelOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.panel-products');
const resourcesPanelOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.panel-resources');
const analyticsLinkOf = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('.link-analytics')!;
const reportsLinkOf = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('.link-reports')!;
const panelInputOf = (el: HTMLElement) => el.querySelector<HTMLInputElement>('.panel-input')!;
const viewportOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.nav-viewport');
const indicatorOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.nav-indicator');
const beforeOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.before')!;
const afterOf = (el: HTMLElement) => el.querySelector<HTMLButtonElement>('.after')!;
const readOut = (el: HTMLElement, attr: string) => el.querySelector(`output[data-${attr}]`)!.textContent;
const frame = () => new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

async function openProducts(t: SpecContext) {
  await t.user.click(productsTrigOf(t.el));
  await t.settle();
  await frame();
  await t.settle();
}

runComponentSpec(defineComponentSpec({
  name: 'navigation-menu',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('.nav-root')!,
  hover: true,

  render: [
    {
      name: 'renders a <nav> landmark with default Main aria-label, closed triggers, and aria-current=page on active links',
      run: (t) => {
        expect(t.target.tagName).toBe('NAV');
        expect(t.target.getAttribute('aria-label')).toBe('Main');
        expect(t.target.getAttribute('data-orientation')).toBe('horizontal');

        const prod = productsTrigOf(t.el);
        expect(prod.getAttribute('type')).toBe('button');
        expect(prod.getAttribute('aria-expanded')).toBe('false');
        expect(prod.hasAttribute('aria-controls')).toBe(false);
        expect(prod.getAttribute('data-state')).toBe('closed');

        expect(pricingLinkOf(t.el).getAttribute('aria-current')).toBe('page');
        expect(pricingLinkOf(t.el).getAttribute('data-active')).toBe('');
        expect(viewportOf(t.el)).toBeNull();
        expect(productsPanelOf(t.el)).toBeNull();
      },
    },
    {
      name: 'opens content inside the shared viewport, exposes viewport and indicator CSS variables, and marks indicator aria-hidden',
      run: async (t) => {
        await openProducts(t);
        const prod = productsTrigOf(t.el);
        const vp = viewportOf(t.el)!;
        const panel = productsPanelOf(t.el)!;
        const ind = indicatorOf(t.el)!;

        expect(vp).not.toBeNull();
        expect(panel).not.toBeNull();
        expect(vp.contains(panel)).toBe(true);
        expect(prod.getAttribute('aria-expanded')).toBe('true');
        expect(prod.getAttribute('aria-controls')).toBe(panel.id);
        expect(panel.getAttribute('aria-labelledby')).toBe(prod.id);

        expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-width')).not.toBe('');
        expect(vp.style.getPropertyValue('--primitives-navigation-menu-viewport-left')).not.toBe('');
        expect(ind.getAttribute('aria-hidden')).toBe('true');
        expect(ind.style.getPropertyValue('--primitives-navigation-menu-indicator-size')).not.toBe('');
      },
    },
    {
      name: 'crossfades panels inside the viewport with data-motion when switching triggers, and closes when selecting a link or clicking outside',
      run: async (t) => {
        await openProducts(t);
        await t.user.click(resourcesTrigOf(t.el));
        await t.settle();

        const prodPanel = productsPanelOf(t.el)!;
        const resPanel = resourcesPanelOf(t.el)!;
        expect(prodPanel).not.toBeNull();
        expect(resPanel).not.toBeNull();
        expect(resPanel.getAttribute('data-motion')).toBe('from-end');
        expect(prodPanel.getAttribute('data-motion')).toBe('to-start');

        await t.user.click(el(t).querySelector<HTMLAnchorElement>('.link-guides')!);
        await t.settle();
        expect(readOut(t.el, 'selected')).toBe('guides');
        expect(readOut(t.el, 'active')).toBe('none');
        expect(viewportOf(t.el)).toBeNull();

        await openProducts(t);
        await t.user.click(afterOf(t.el));
        await t.settle();
        expect(readOut(t.el, 'active')).toBe('none');
      },
    },
    {
      name: 'renders content inline inside the list item when no viewport is mounted',
      props: { withViewport: false },
      run: async (t) => {
        await openProducts(t);
        const panel = productsPanelOf(t.el)!;
        expect(panel).not.toBeNull();
        expect(productsTrigOf(t.el).parentElement!.contains(panel)).toBe(true);
      },
    },
    {
      name: 'starts open when defaultValue is set',
      props: { defaultValue: 'resources' },
      run: async (t) => {
        await t.settle();
        expect(resourcesPanelOf(t.el)).not.toBeNull();
        expect(resourcesTrigOf(t.el).getAttribute('aria-expanded')).toBe('true');
      },
    },
    {
      name: 'preserves user element classes in template mode',
      usages: ['template'],
      run: async (t) => {
        expect(t.target.classList.contains('custom-nav')).toBe(true);
        expect(t.el.querySelector('.nav-list')!.classList.contains('custom-list')).toBe(true);
        expect(t.el.querySelector('li')!.classList.contains('custom-item')).toBe(true);
        expect(productsTrigOf(t.el).classList.contains('custom-trig')).toBe(true);

        await openProducts(t);
        expect(productsPanelOf(t.el)!.classList.contains('custom-panel')).toBe(true);
        expect(analyticsLinkOf(t.el).classList.contains('custom-link')).toBe(true);
        expect(indicatorOf(t.el)!.classList.contains('custom-ind')).toBe(true);
        expect(viewportOf(t.el)!.classList.contains('custom-vp')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('<nav');
      expect(html).toContain('aria-label="Main"');
      expect(html).toContain('aria-current="page"');
    },
    afterHydrate: async (t) => {
      await openProducts(t);
      expect(productsPanelOf(t.el)).not.toBeNull();
      await t.user.click(analyticsLinkOf(t.el));
      await t.settle();
      expect(readOut(t.el, 'selected')).toBe('analytics');
      expect(readOut(t.el, 'active')).toBe('none');
    },
  },

  agent: {
    kind: 'navigation-menu',
    label: 'Main',
    state: { value: null, open: false, actions: ['setValue', 'close', 'press'] },
    steps: [
      { action: 'setValue', args: ['Products'], state: { value: 'products', open: true } },
      { action: 'setValue', args: ['resources'], state: { value: 'resources', open: true } },
      { action: 'close', args: [], state: { value: null, open: false } },
    ],
  },

  a11y: {
    states: [
      { name: 'closed' },
      { name: 'open in viewport', run: openProducts },
      { name: 'open inline without viewport', props: { withViewport: false }, run: openProducts },
      { name: 'closed with unmountOnHide=false', props: { unmountOnHide: false } },
      { name: 'vertical orientation', props: { orientation: 'vertical' }, run: openProducts },
    ],
    keyboard: [
      {
        name: 'roams triggers and links, enters content via ArrowDown/Tab, ignores inputs on arrows, and restores trigger on Shift+Tab/Escape',
        run: async (t) => {
          const prod = productsTrigOf(t.el);
          const res = resourcesTrigOf(t.el);
          const pricing = pricingLinkOf(t.el);

          beforeOf(t.el).focus();
          await t.user.tab();
          expect(document.activeElement).toBe(prod);

          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(res);

          await t.user.keyboard('{ArrowRight}');
          expect(document.activeElement).toBe(pricing);

          await t.user.keyboard('{Home}');
          expect(document.activeElement).toBe(prod);

          // Enter opens Products; ArrowDown enters its content panel on first link.
          await t.user.keyboard('{Enter}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('products');

          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(analyticsLinkOf(t.el));

          // ArrowDown moves to second link.
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(reportsLinkOf(t.el));

          // Tab moves into the text input inside content; ArrowDown inside input does not hijack focus!
          await t.user.tab();
          expect(document.activeElement).toBe(panelInputOf(t.el));
          await t.user.keyboard('{ArrowDown}');
          expect(document.activeElement).toBe(panelInputOf(t.el));

          // Shift+Tab walks back to first link and then back to Products trigger.
          await t.user.tab({ shift: true });
          expect(document.activeElement).toBe(reportsLinkOf(t.el));
          await t.user.tab({ shift: true });
          expect(document.activeElement).toBe(analyticsLinkOf(t.el));
          await t.user.tab({ shift: true });
          expect(document.activeElement).toBe(prod);

          // Forward Tab from open trigger enters content again; Escape closes and returns focus to trigger.
          await t.user.tab();
          expect(document.activeElement).toBe(analyticsLinkOf(t.el));
          await t.user.keyboard('{Escape}');
          await t.settle();
          expect(readOut(t.el, 'active')).toBe('none');
          expect(document.activeElement).toBe(prod);
        },
      },
      {
        name: 'reverses horizontal trigger navigation in RTL',
        props: { dir: 'rtl' },
        run: async (t) => {
          productsTrigOf(t.el).focus();
          await t.user.keyboard('{ArrowLeft}');
          expect(document.activeElement).toBe(resourcesTrigOf(t.el));
        },
      },
    ],
  },
}));

function el(t: SpecContext) {
  return t.el;
}

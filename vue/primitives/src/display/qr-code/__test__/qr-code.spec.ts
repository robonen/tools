import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const SVG_NS = 'http://www.w3.org/2000/svg';

const svgOf = (el: HTMLElement) => el.querySelector<SVGSVGElement>('[data-primitives-qr-code-root]')!;
const cellsOf = (el: HTMLElement) => el.querySelector<SVGPathElement>('[data-qr-cells]')!;

runComponentSpec(defineComponentSpec({
  name: 'qr-code',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: svgOf as unknown as (el: HTMLElement) => HTMLElement,

  render: [
    {
      name: 'renders an SVG role="img" in the SVG namespace with viewBox, background, cells, 3 finder markers, and logo',
      run: (t) => {
        const svg = svgOf(t.el);
        const cells = cellsOf(t.el);

        expect(svg.namespaceURI).toBe(SVG_NS);
        expect(svg.getAttribute('role')).toBe('img');
        expect(svg.getAttribute('aria-label')).toBe('Repository QR code');
        expect(svg.getAttribute('viewBox')).not.toBeNull();
        expect(Number(svg.getAttribute('data-qr-size'))).toBeGreaterThanOrEqual(21);

        expect(cells.namespaceURI).toBe(SVG_NS);
        expect(cells.getAttribute('d')!.length).toBeGreaterThan(0);
        expect(svg.querySelector('[data-qr-background]')?.namespaceURI).toBe(SVG_NS);
        expect(svg.querySelectorAll('[data-qr-marker]').length).toBe(3);
        expect(svg.querySelector('[data-qr-logo]')).not.toBeNull();
      },
    },
    {
      name: 'recomputes cell path geometry when pattern or encoded value changes',
      run: async (t) => {
        const initialSize = Number(svgOf(t.el).getAttribute('data-qr-size'));
        const squareD = cellsOf(t.el).getAttribute('d')!;
        expect(squareD).not.toContain('A');

        await t.user.click(t.el.querySelector<HTMLElement>('[data-dot]')!);
        await t.settle();
        const dotD = cellsOf(t.el).getAttribute('d')!;
        expect(dotD).toContain('A');
        expect(dotD).not.toBe(squareD);

        await t.user.click(t.el.querySelector<HTMLElement>('[data-long]')!);
        await t.settle();
        expect(Number(svgOf(t.el).getAttribute('data-qr-size'))).toBeGreaterThan(initialSize);
      },
    },
    {
      name: 'preserves custom classes on SVG parts in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(svgOf(t.el).classList.contains('custom-qr-svg')).toBe(true);
        expect(t.el.querySelector('.custom-qr-bg')).not.toBeNull();
        expect(t.el.querySelector('.custom-qr-cells')).not.toBeNull();
        expect(t.el.querySelector('.custom-qr-logo')).not.toBeNull();
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="img"');
      expect(html).toContain('data-primitives-qr-code-root');
      expect(html).toContain('data-qr-cells');
      expect(html).toContain('data-qr-marker');
    },
    afterHydrate: async (t) => {
      await t.user.click(t.el.querySelector<HTMLElement>('[data-dot]')!);
      await t.settle();
      expect(cellsOf(t.el).getAttribute('d')).toContain('A');
    },
  },

  agent: null,

  a11y: {
    states: [
      { name: 'square pattern with markers and logo' },
      { name: 'fluid pattern', props: { initialPattern: 'fluid' } },
    ],
    keyboard: [],
  },
}));

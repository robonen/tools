import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const areaThumbOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.cluster-area-thumb')!;
const hueThumbOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.cluster-hue-thumb')!;
const alphaThumbOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.cluster-alpha-thumb')!;
const swatchOf = (t: SpecContext) => t.el.querySelector<HTMLElement>('.cluster-swatch')!;
const labelOf = (t: SpecContext) => t.el.querySelector<HTMLLabelElement>('label')!;

runComponentSpec(defineComponentSpec({
  name: 'color-field',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLInputElement>('.cluster-input')!,

  render: [
    {
      name: 'links ColorFieldLabel via aria-labelledby across input, area, hue, and alpha thumbs and renders swatch',
      run: (t) => {
        const label = labelOf(t);
        expect(label.id).not.toBe('');
        expect(label.getAttribute('for')).toBe(t.target.id);
        expect(t.target.getAttribute('aria-labelledby')).toBe(label.id);
        expect(areaThumbOf(t).getAttribute('aria-labelledby')).toBe(label.id);
        expect(hueThumbOf(t).getAttribute('aria-labelledby')).toBe(label.id);
        expect(alphaThumbOf(t).getAttribute('aria-labelledby')).toBe(label.id);
        expect(t.target.value.toLowerCase()).toBe('#ff0000');

        const swatch = swatchOf(t);
        expect(swatch.getAttribute('role')).toBe('img');
        expect(swatch.getAttribute('aria-label')?.toLowerCase()).toBe('#ff0000ff');
      },
    },
    {
      name: 'parses valid typed color strings, marks invalid drafts aria-invalid without committing, and snaps back on blur',
      run: async (t) => {
        await t.user.clear(t.target);
        await t.user.type(t.target, '#00ff00');
        await t.settle();
        expect(t.el.querySelector('output')!.textContent?.toLowerCase()).toBe('#00ff00');
        expect(hueThumbOf(t).getAttribute('aria-valuenow')).toBe('120');

        await t.user.clear(t.target);
        await t.user.type(t.target, 'not-a-color');
        await t.settle();
        expect(t.target.getAttribute('aria-invalid')).toBe('true');
        expect(t.el.querySelector('output')!.textContent?.toLowerCase()).toBe('#00ff00');

        // Blur restores canonical hex string
        hueThumbOf(t).focus();
        await t.settle();
        expect(t.target.value.toLowerCase()).toBe('#00ff00');
        expect(t.target.hasAttribute('aria-invalid')).toBe(false);
      },
    },
    {
      name: 'synchronizes HueSlider, AlphaSlider, ColorArea, Swatch, and Input across one canonical HSVA with preserve-hue',
      run: async (t) => {
        // Nudge hue 0 -> 120 (8 steps of 15°)
        const hueThumb = hueThumbOf(t);
        hueThumb.focus();
        for (let i = 0; i < 8; i++)
          await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(t.target.value.toLowerCase()).toBe('#00ff00');

        // Collapse saturation to 0 via ColorArea Home, then restore via End: hue 120 survives!
        const areaThumb = areaThumbOf(t);
        areaThumb.focus();
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(t.target.value.toLowerCase()).toBe('#ffffff');
        expect(hueThumb.getAttribute('aria-valuenow')).toBe('120');

        await t.user.keyboard('{End}');
        await t.settle();
        expect(t.target.value.toLowerCase()).toBe('#00ff00');

        // Drop alpha to 0 via AlphaSlider Home -> swatch updates rgba(..., 0)
        const alphaThumb = alphaThumbOf(t);
        alphaThumb.focus();
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(swatchOf(t).style.background).toContain('rgba(0, 255, 0, 0)');
      },
    },
    {
      name: 'decorative swatch sets aria-hidden="true" and omits role="img"',
      props: { decorativeSwatch: true },
      run: (t) => {
        const swatch = swatchOf(t);
        expect(swatch.hasAttribute('role')).toBe(false);
        expect(swatch.getAttribute('aria-hidden')).toBe('true');
      },
    },
    {
      name: 'submits #rrggbbaa in native <form> and restores defaultValue on form.reset()',
      props: { name: 'brandColor', defaultValue: '#ff0000' },
      run: async (t) => {
        const form = t.el.closest('form') ?? t.el.querySelector('form')!;
        expect(String(new FormData(form).get('brandColor')).toLowerCase()).toBe('#ff0000ff');

        await t.user.clear(t.target);
        await t.user.type(t.target, '#0000ff');
        await t.settle();
        expect(String(new FormData(form).get('brandColor')).toLowerCase()).toBe('#0000ffff');

        form.reset();
        await t.settle();
        expect(String(new FormData(form).get('brandColor')).toLowerCase()).toBe('#ff0000ff');
      },
    },
    {
      name: 'disabled propagates across input and all nested sub-pickers',
      props: { disabled: true },
      run: (t) => {
        expect(t.target.disabled).toBe(true);
        expect(areaThumbOf(t).getAttribute('aria-disabled')).toBe('true');
        expect(hueThumbOf(t).getAttribute('aria-disabled')).toBe('true');
        expect(alphaThumbOf(t).getAttribute('aria-disabled')).toBe('true');
      },
    },
    {
      name: 'keeps user attributes in as="template"',
      usages: ['template'],
      run: (t) => {
        expect(t.target.classList.contains('mine')).toBe(true);
        expect(t.el.querySelector('.field-root')!.classList.contains('mine-root')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('Brand color');
      expect(html).toContain('#ff0000');
    },
    afterHydrate: async (t) => {
      hueThumbOf(t).focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(hueThumbOf(t).getAttribute('aria-valuenow')).toBe('15');
    },
  },

  agent: {
    kind: 'color-field',
    label: 'Brand color',
    state: { value: '#ff0000' },
    steps: [
      { action: 'setValue', args: ['#3366ff'], state: { value: '#3366ff' } },
    ],
  },

  a11y: {
    states: [
      { name: 'default cluster' },
      { name: 'decorative swatch', props: { decorativeSwatch: true } },
      { name: 'disabled cluster', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Tab moves sequentially through area, hue, alpha, and text input controls',
        run: async (t) => {
          areaThumbOf(t).focus();
          expect(document.activeElement).toBe(areaThumbOf(t));
          await t.user.tab();
          expect(document.activeElement).toBe(hueThumbOf(t));
          await t.user.tab();
          expect(document.activeElement).toBe(alphaThumbOf(t));
          await t.user.tab();
          expect(document.activeElement).toBe(t.target);
        },
      },
    ],
  },
}));

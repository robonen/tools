import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const cursorOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-waveform-cursor]')!;
const regionOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-waveform-region="r1"]')!;
const edgeOf = (t: SpecContext, edge: 'start' | 'end') =>
  t.el.querySelector<HTMLElement>(`[data-edge="${edge}"]`)!;

runComponentSpec(defineComponentSpec({
  name: 'waveform',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-waveform-root]')!,

  render: [
    {
      name: 'renders resampled bars (100 for 300px), playback cursor slider, and labelled region with start/end sliders',
      run: async (t) => {
        await t.settle();
        expect(t.el.querySelectorAll('[data-waveform-bar]')).toHaveLength(100);

        const cursor = cursorOf(t);
        expect(cursor.getAttribute('role')).toBe('slider');
        expect(cursor.getAttribute('aria-label')).toBe('Playback position');
        expect(cursor.getAttribute('aria-valuenow')).toBe('25');
        expect(cursor.getAttribute('aria-valuemin')).toBe('0');
        expect(cursor.getAttribute('aria-valuemax')).toBe('100');

        const region = regionOf(t);
        expect(region.getAttribute('role')).toBe('group');
        expect(region.getAttribute('aria-label')).toContain('Intro');
        expect(edgeOf(t, 'start').getAttribute('aria-valuenow')).toBe('10');
        expect(edgeOf(t, 'end').getAttribute('aria-valuenow')).toBe('30');
      },
    },
    {
      name: 'renders WaveformEmpty and sets data-empty when duration is 0',
      props: { duration: 0 },
      run: async (t) => {
        await t.settle();
        expect(t.target.hasAttribute('data-empty')).toBe(true);
        expect(t.el.querySelector('[data-waveform-empty]')?.textContent?.trim()).toBe('No audio');
      },
    },
    {
      name: 'disabled sets tabindex=-1 and aria-disabled on cursor and handles and blocks seeks',
      props: { disabled: true },
      run: async (t) => {
        await t.settle();
        const cursor = cursorOf(t);
        expect(cursor.tabIndex).toBe(-1);
        expect(cursor.getAttribute('aria-disabled')).toBe('true');

        cursor.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(cursor.getAttribute('aria-valuenow')).toBe('25');
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: async (t) => {
        await t.settle();
        expect(t.target.classList.contains('mine-wf-root')).toBe(true);
        expect(t.el.querySelector('[data-waveform-bars]')?.classList.contains('mine-wf-bars')).toBe(true);
        expect(regionOf(t).classList.contains('mine-wf-region')).toBe(true);
        expect(edgeOf(t, 'start').classList.contains('mine-wf-handle')).toBe(true);
        expect(cursorOf(t).classList.contains('mine-wf-cursor')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-waveform-root');
      expect(html).toContain('aria-label="Playback position"');
      expect(html).toContain('aria-label="Region start"');
    },
    afterHydrate: async (t) => {
      const cursor = cursorOf(t);
      cursor.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(cursor.getAttribute('aria-valuenow')).toBe('30');
    },
  },

  agent: {
    kind: 'waveform',
    label: 'Track waveform',
    state: {
      duration: 100,
      currentTime: 25,
      regionCount: 1,
      empty: false,
      loading: false,
      mode: 'bars',
    },
    steps: [
      { action: 'seek', args: [60], state: { currentTime: 60 } },
      { action: 'addRegion', args: [{ id: 'r2', start: 50, end: 75 }], state: { regionCount: 2 } },
      { action: 'removeRegion', args: ['r1'], state: { regionCount: 1 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default with region' },
      { name: 'empty', props: { duration: 0 } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'Cursor Arrow/Shift+Arrow/Home/End scrub playback, region handle trims edge, and Delete removes region',
        run: async (t) => {
          await t.settle();
          const cursor = cursorOf(t);
          cursor.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(cursor.getAttribute('aria-valuenow')).toBe('30');

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          await t.settle();
          expect(cursor.getAttribute('aria-valuenow')).toBe('50');

          await t.user.keyboard('{End}');
          await t.settle();
          expect(cursor.getAttribute('aria-valuenow')).toBe('100');

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(cursor.getAttribute('aria-valuenow')).toBe('0');

          const startHandle = edgeOf(t, 'start');
          startHandle.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(startHandle.getAttribute('aria-valuenow')).toBe('15');

          const region = regionOf(t);
          region.focus();
          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(t.el.querySelector('[data-waveform-region="r1"]')).toBeNull();
        },
      },
      {
        name: 'RTL reverses ArrowLeft and ArrowRight on playback cursor',
        props: { dir: 'rtl' },
        run: async (t) => {
          await t.settle();
          const cursor = cursorOf(t);
          cursor.focus();
          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(cursor.getAttribute('aria-valuenow')).toBe('30');
        },
      },
    ],
  },
}));

import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const cursorOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[data-time-ruler-cursor]')!;
const readoutOf = (t: SpecContext) => {
  const [off, zm] = t.el.querySelector('[data-readout]')!.textContent!.split(':');
  return { offset: Number.parseFloat(off!), zoom: Number.parseInt(zm!, 10) };
};

runComponentSpec(defineComponentSpec({
  name: 'time-ruler',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-time-ruler-root]')!,

  render: [
    {
      name: 'renders role="group" ruler with projected ticks, labels, playhead cursor, and polite summary',
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('role')).toBe('group');
        expect(t.target.getAttribute('data-orientation')).toBe('horizontal');
        expect(t.target.tabIndex).toBe(0);

        const ticks = t.el.querySelectorAll('[data-time-ruler-tick]');
        expect(ticks.length).toBeGreaterThan(0);

        const cursor = cursorOf(t);
        expect(cursor.getAttribute('aria-hidden')).toBe('true');
        // time 2s * 100px/s = 200px
        expect(cursor.style.left).toBe('200px');

        const summary = t.el.querySelector('[role="status"]')!;
        expect(summary.getAttribute('aria-live')).toBe('polite');
      },
    },
    {
      name: 'renders SMPTE HH:MM:SS:FF labels in timecode mode',
      props: { mode: 'timecode', defaultZoom: 200 },
      run: async (t) => {
        await t.settle();
        const labels = Array.from(t.el.querySelectorAll<HTMLElement>('[data-time-ruler-label]'))
          .map(node => node.textContent?.trim() ?? '')
          .filter(Boolean);
        expect(labels.length).toBeGreaterThan(0);
        for (const text of labels)
          expect(text).toMatch(/^\d{2}:\d{2}:\d{2}:\d{2}$/);
      },
    },
    {
      name: 'disabled removes tabindex, sets aria-disabled, and blocks keyboard pan/zoom',
      props: { disabled: true },
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('tabindex')).toBeNull();
        expect(t.target.getAttribute('aria-disabled')).toBe('true');

        t.target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        await t.settle();
        expect(readoutOf(t).offset).toBe(0);
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: async (t) => {
        await t.settle();
        expect(t.target.classList.contains('mine-ruler-root')).toBe(true);
        expect(t.el.querySelector('[data-time-ruler-tick]')?.classList.contains('mine-ruler-tick')).toBe(true);
        expect(cursorOf(t).classList.contains('mine-ruler-cursor')).toBe(true);
        expect(t.el.querySelector('[role="status"]')?.classList.contains('mine-ruler-summary')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-time-ruler-root');
      expect(html).toContain('data-time-ruler-cursor');
    },
    afterHydrate: async (t) => {
      await t.settle();
      t.target.focus();
      await t.user.keyboard('+');
      await t.settle();
      expect(readoutOf(t).zoom).toBe(120);
    },
  },

  agent: {
    kind: 'time-ruler',
    label: 'Timeline ruler',
    state: {
      offset: 0,
      zoom: 100,
      duration: 600,
      fps: 30,
      mode: 'seconds',
    },
    steps: [
      { action: 'setOffset', args: [15], state: { offset: 15 } },
      { action: 'setZoom', args: [200], state: { zoom: 200 } },
      { action: 'reset', state: { offset: 0, zoom: 100 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default seconds' },
      { name: 'timecode mode', props: { mode: 'timecode' } },
      { name: 'disabled', props: { disabled: true } },
    ],
    keyboard: [
      {
        name: 'ArrowRight pans forward (Shift pans further), ArrowLeft clamps at 0, and +/- zoom within bounds',
        run: async (t) => {
          await t.settle();
          t.target.focus();

          await t.user.keyboard('{ArrowLeft}');
          await t.settle();
          expect(readoutOf(t).offset).toBe(0);

          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          const minorOff = readoutOf(t).offset;
          expect(minorOff).toBeGreaterThan(0);

          await t.user.keyboard('{Shift>}{ArrowRight}{/Shift}');
          await t.settle();
          expect(readoutOf(t).offset - minorOff).toBeGreaterThan(minorOff);

          await t.user.keyboard('+');
          await t.settle();
          expect(readoutOf(t).zoom).toBe(120);

          await t.user.keyboard('-');
          await t.settle();
          expect(readoutOf(t).zoom).toBe(100);
        },
      },
    ],
  },
}));

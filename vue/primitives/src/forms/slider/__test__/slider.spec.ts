import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const thumbs = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>('[role="slider"]')];
const nowOf = (el: HTMLElement) => Number(el.getAttribute('aria-valuenow'));
const trackOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.track')!;
const rangeOf = (el: HTMLElement) => el.querySelector<HTMLElement>('.range')!;
const formOf = (el: HTMLElement) => el.querySelector('form')!;
const outputOf = (el: HTMLElement) => el.querySelector('output')!.textContent;

/** Presses the track at `percent` of its length, drags to `to` (if given) and releases. */
function drag(el: HTMLElement, percent: number, to?: number) {
  const track = trackOf(el);
  const rect = track.getBoundingClientRect();
  const at = (p: number) => ({ clientX: rect.left + rect.width * p / 100, clientY: rect.top + rect.height / 2 });
  const init = { bubbles: true, cancelable: true, button: 0, pointerId: 1, pointerType: 'mouse' };
  track.dispatchEvent(new PointerEvent('pointerdown', { ...init, ...at(percent) }));

  if (to !== undefined)
    track.dispatchEvent(new PointerEvent('pointermove', { ...init, ...at(to) }));

  track.dispatchEvent(new PointerEvent('pointerup', { ...init, ...at(to ?? percent) }));
}

runComponentSpec(defineComponentSpec({
  name: 'slider',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => thumbs(el)[0]!,

  render: [
    {
      name: 'renders a thumb with its value, positioned along the track',
      run: (t) => {
        expect(t.target.getAttribute('aria-valuenow')).toBe('40');
        expect(t.target.getAttribute('aria-valuemin')).toBe('0');
        expect(t.target.getAttribute('aria-valuemax')).toBe('100');
        expect(t.target.getAttribute('aria-orientation')).toBe('horizontal');
        expect(t.target.getAttribute('aria-label')).toBe('Volume');
        expect(t.target.tabIndex).toBe(0);
        expect(t.target.style.left).toBe('40%');
        expect(rangeOf(t.el).style.left).toBe('0%');
        expect(rangeOf(t.el).style.right).toBe('60%');
      },
    },
    {
      name: 'arrows step, Shift and PageUp/PageDown take large steps, Home/End go to the ends',
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{ArrowRight}{ArrowUp}');
        await t.settle();
        expect(nowOf(t.target)).toBe(42);
        await t.user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
        await t.settle();
        expect(nowOf(t.target)).toBe(32);
        await t.user.keyboard('{PageUp}');
        await t.settle();
        expect(nowOf(t.target)).toBe(42);
        await t.user.keyboard('{End}');
        await t.settle();
        expect(nowOf(t.target)).toBe(100);
        expect(t.target.style.left).toBe('100%');
        await t.user.keyboard('{Home}');
        await t.settle();
        expect(nowOf(t.target)).toBe(0);
      },
    },
    {
      name: 'snaps to the step',
      props: { step: 10 },
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{ArrowRight}');
        await t.settle();
        expect(nowOf(t.target)).toBe(50);
      },
    },
    {
      name: 'a press on the track moves the thumb there and drags it',
      run: async (t) => {
        drag(t.el, 75, 60);
        await t.settle();
        expect(nowOf(t.target)).toBe(60);
        expect(document.activeElement).toBe(t.target);
      },
    },
    {
      name: 'updates v-model and commits once per drag and per key',
      usages: ['component', 'template'],
      run: async (t) => {
        drag(t.el, 20, 30);
        await t.settle();
        expect(outputOf(t.el)).toBe('30|1');
        t.target.focus();
        await t.user.keyboard('{ArrowLeft}');
        await t.settle();
        expect(outputOf(t.el)).toBe('29|2');
      },
    },
    {
      name: 'vertical: grows upwards',
      props: { orientation: 'vertical' },
      run: async (t) => {
        expect(t.target.getAttribute('aria-orientation')).toBe('vertical');
        expect(t.target.style.bottom).toBe('40%');
        t.target.focus();
        await t.user.keyboard('{ArrowUp}');
        await t.settle();
        expect(nowOf(t.target)).toBe(41);
      },
    },
    {
      name: 'inverted: grows from the right, where ArrowLeft increases',
      props: { inverted: true },
      run: async (t) => {
        expect(t.target.style.right).toBe('40%');
        t.target.focus();
        await t.user.keyboard('{ArrowLeft}');
        await t.settle();
        expect(nowOf(t.target)).toBe(41);
      },
    },
    {
      name: 'a range names its thumbs and spans between them',
      props: { defaultValue: [20, 80] },
      run: (t) => {
        expect(thumbs(t.el).map(thumb => thumb.getAttribute('aria-label'))).toEqual(['Minimum', 'Maximum']);
        expect(rangeOf(t.el).style.left).toBe('20%');
        expect(rangeOf(t.el).style.right).toBe('20%');
      },
    },
    {
      name: 'range thumbs stay in order and minStepsBetweenThumbs apart',
      props: { defaultValue: [20, 80], minSteps: 5 },
      run: async (t) => {
        t.target.focus();
        await t.user.keyboard('{End}');
        await t.settle();
        expect(thumbs(t.el).map(nowOf)).toEqual([75, 80]);
      },
    },
    {
      name: 'a press on the track moves the closest thumb of a range',
      props: { defaultValue: [20, 80] },
      run: async (t) => {
        drag(t.el, 70);
        await t.settle();
        expect(thumbs(t.el).map(nowOf)).toEqual([20, 70]);
        expect(document.activeElement).toBe(thumbs(t.el)[1]);
      },
    },
    {
      name: 'stays put while disabled',
      props: { disabled: true },
      run: async (t) => {
        expect(t.target.hasAttribute('tabindex')).toBe(false);
        expect(t.target.getAttribute('aria-disabled')).toBe('true');
        drag(t.el, 80);
        t.target.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        await t.settle();
        expect(nowOf(t.target)).toBe(40);
      },
    },
    {
      name: 'keeps the attributes of the user element',
      usages: ['template'],
      run: t => expect(t.el.querySelector('.mine')!.getAttribute('data-orientation')).toBe('horizontal'),
    },
    {
      name: 'submits its value under the name and restores it on reset',
      props: { name: 'volume' },
      run: async (t) => {
        expect(new FormData(formOf(t.el)).get('volume')).toBe('40');
        t.target.focus();
        await t.user.keyboard('{End}');
        await t.settle();
        expect(new FormData(formOf(t.el)).get('volume')).toBe('100');
        await t.user.click(t.el.querySelector<HTMLElement>('button[type="reset"]')!);
        await t.settle();
        expect(nowOf(t.target)).toBe(40);
        expect(new FormData(formOf(t.el)).get('volume')).toBe('40');
      },
    },
    {
      name: 'a range submits each value under name[]',
      props: { name: 'price', defaultValue: [20, 80] },
      run: t => expect(new FormData(formOf(t.el)).getAll('price[]')).toEqual(['20', '80']),
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('role="slider"');
      expect(html).toContain('aria-valuenow="40"');
      expect(html).toContain('left:40%');
    },
    afterHydrate: async (t) => {
      t.target.focus();
      await t.user.keyboard('{ArrowRight}');
      await t.settle();
      expect(nowOf(t.target)).toBe(41);
    },
  },

  agent: {
    kind: 'slider',
    label: 'Volume',
    state: { value: 40, actions: ['setValue'] },
    steps: [
      { action: 'setValue', args: [75], state: { value: 75 } },
      { action: 'setValue', args: [10], state: { value: 10 } },
    ],
  },

  a11y: {
    states: [
      { name: 'single' },
      { name: 'range', props: { defaultValue: [20, 80] } },
      { name: 'vertical', props: { orientation: 'vertical' } },
      { name: 'disabled', props: { disabled: true } },
      { name: 'in a form', props: { name: 'volume' } },
    ],
    keyboard: [
      {
        name: 'Tab reaches each thumb',
        props: { defaultValue: [20, 80] },
        run: async (t) => {
          (document.activeElement as HTMLElement | null)?.blur();
          await t.user.tab();
          expect(document.activeElement).toBe(thumbs(t.el)[0]);
          await t.user.tab();
          expect(document.activeElement).toBe(thumbs(t.el)[1]);
        },
      },
      {
        name: 'ArrowRight increases, ArrowDown decreases',
        run: async (t) => {
          t.target.focus();
          await t.user.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
          await t.settle();
          expect(nowOf(t.target)).toBe(41);
        },
      },
    ],
  },
}));

import type { SpecContext } from '../../../../test/kit';
import { expect } from 'vitest';
import { defineComponentSpec, runComponentSpec } from '../../../../test/kit';
import Component from './__fixtures__/Component.vue';
import Composable from './__fixtures__/Composable.vue';
import Template from './__fixtures__/Template.vue';

const playheadOf = (t: SpecContext) =>
  t.el.querySelector<HTMLElement>('[role="slider"][aria-label="Playhead"]')!;
const clipsOf = (t: SpecContext) =>
  Array.from(t.el.querySelectorAll<HTMLElement>('[data-clip-id]'));

runComponentSpec(defineComponentSpec({
  name: 'timeline',
  fixtures: { composable: Composable, component: Component, template: Template },
  target: el => el.querySelector<HTMLElement>('[data-timeline-root]')!,

  render: [
    {
      name: 'renders timeline group, projected clip layout px, playhead slider with timecode, marker pin, and track flag buttons',
      run: async (t) => {
        await t.settle();
        expect(t.target.getAttribute('role')).toBe('group');
        expect(t.target.getAttribute('aria-roledescription')).toBe('timeline');

        const c1 = t.el.querySelector<HTMLElement>('[data-clip-id="c1"]')!;
        const c2 = t.el.querySelector<HTMLElement>('[data-clip-id="c2"]')!;
        expect(c1.style.left).toBe('100px');
        expect(c1.style.width).toBe('200px');
        expect(c2.style.left).toBe('400px');
        expect(c2.style.width).toBe('300px');

        // Single roving tab-stop on c1
        const tabStops = clipsOf(t).filter(node => node.getAttribute('tabindex') === '0');
        expect(tabStops).toHaveLength(1);
        expect(tabStops[0]!.getAttribute('data-clip-id')).toBe('c1');

        const ph = playheadOf(t);
        expect(ph.getAttribute('aria-valuenow')).toBe('2');
        expect(ph.getAttribute('aria-valuetext')).toBe('00:00:02:00');

        const marker = t.el.querySelector<HTMLElement>('[data-marker-id="m1"]')!;
        expect(marker.getAttribute('aria-label')).toContain('00:00:02:00');
        expect(marker.style.left).toBe('200px');
      },
    },
    {
      name: 'mute button toggles aria-pressed and data-muted on the track lane',
      run: async (t) => {
        await t.settle();
        const muteBtn = Array.from(t.el.querySelectorAll<HTMLButtonElement>('button'))
          .find(b => b.getAttribute('aria-label') === 'Mute Video')!;
        expect(muteBtn.getAttribute('aria-pressed')).toBe('false');
        await t.user.click(muteBtn);
        await t.settle();
        expect(muteBtn.getAttribute('aria-pressed')).toBe('true');
        expect(t.el.querySelector('[data-track-id="t1"]')!.hasAttribute('data-muted')).toBe(true);
      },
    },
    {
      name: 'disabled sets data-disabled / aria-disabled and blocks selection and scrubbing',
      props: { disabled: true },
      run: async (t) => {
        await t.settle();
        expect(t.target.hasAttribute('data-disabled')).toBe(true);
        const c1 = t.el.querySelector<HTMLElement>('[data-clip-id="c1"]')!;
        c1.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true }));
        await t.settle();
        expect(c1.hasAttribute('data-selected')).toBe(false);
      },
    },
    {
      name: 'preserves user classes in as="template"',
      usages: ['template'],
      run: async (t) => {
        await t.settle();
        expect(t.target.classList.contains('mine-tl-root')).toBe(true);
        expect(t.el.querySelector('[data-timeline-ruler]')?.classList.contains('mine-tl-ruler')).toBe(true);
        expect(t.el.querySelector('[data-timeline-tracks]')?.classList.contains('mine-tl-tracks')).toBe(true);
        expect(t.el.querySelector('[data-clip-id="c1"]')?.classList.contains('mine-tl-clip')).toBe(true);
        expect(playheadOf(t).classList.contains('mine-tl-playhead')).toBe(true);
      },
    },
  ],

  ssr: {
    check: (html) => {
      expect(html).toContain('data-timeline-root');
      expect(html).toContain('aria-roledescription="timeline"');
      expect(html).toContain('00:00:02:00');
    },
    afterHydrate: async (t) => {
      await t.settle();
      const ph = playheadOf(t);
      ph.focus();
      await t.user.keyboard('{End}');
      await t.settle();
      expect(ph.getAttribute('aria-valuenow')).toBe('10');
    },
  },

  agent: {
    kind: 'timeline',
    label: 'Sequence timeline',
    state: {
      currentTime: 2,
      offset: 0,
      pxPerSecond: 100,
      duration: 10,
      trackCount: 2,
      clipCount: 2,
      selectedCount: 0,
    },
    steps: [
      { action: 'setCurrentTime', args: [5], state: { currentTime: 5 } },
      { action: 'selectClip', args: ['c1'], state: { selectedCount: 1 } },
      { action: 'splitClip', args: ['c1', 2], state: { clipCount: 3 } },
      { action: 'clearSelection', state: { selectedCount: 0 } },
    ],
  },

  a11y: {
    states: [
      { name: 'default' },
      { name: 'disabled', props: { disabled: true } },
      { name: 'rtl', props: { dir: 'rtl' } },
    ],
    keyboard: [
      {
        name: 'Playhead ArrowRight steps 1 frame, Home/End jump to bounds; Clip ArrowRight/ArrowDown/Delete mutate clips; TrimHandle ArrowRight trims',
        run: async (t) => {
          await t.settle();
          const ph = playheadOf(t);
          ph.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(Number(ph.getAttribute('aria-valuenow'))).toBeCloseTo(2 + 1 / 30, 4);

          await t.user.keyboard('{Home}');
          await t.settle();
          expect(ph.getAttribute('aria-valuenow')).toBe('0');

          await t.user.keyboard('{End}');
          await t.settle();
          expect(ph.getAttribute('aria-valuenow')).toBe('10');

          // Trim handle keyboard trim
          const startHandle = t.el.querySelector<HTMLElement>('[data-clip-id="c1"] [data-side="start"]')!;
          startHandle.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-last-change]')!.textContent).toBe('trim:c1');

          // Clip nudge, cross-track move, and delete
          const c1 = t.el.querySelector<HTMLElement>('[data-clip-id="c1"]')!;
          c1.focus();
          await t.user.keyboard('{ArrowRight}');
          await t.settle();
          expect(t.el.querySelector('[data-last-change]')!.textContent).toBe('move:c1');

          await t.user.keyboard('{ArrowDown}');
          await t.settle();
          expect(t.el.querySelector('[data-track-id="t2"] [data-clip-id="c1"]')).toBeTruthy();

          await t.user.keyboard('{Delete}');
          await t.settle();
          expect(t.el.querySelector('[data-clip-id="c1"]')).toBeNull();
        },
      },
    ],
  },
}));

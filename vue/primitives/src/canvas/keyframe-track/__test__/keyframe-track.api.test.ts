import { expect, it } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { mountFixture } from '../../../../test/kit';
import { TimelineRoot, TimelineTracks } from '../../timeline';
import { KeyframeTrackKeyframe, KeyframeTrackRoot } from '../index';

it('inherits duration, fps, and scale projection when nested inside a TimelineRoot', async () => {
  const Harness = defineComponent({
    setup() {
      return () => h(
        TimelineRoot,
        {
          duration: 10,
          fps: 24,
          defaultPxPerSecond: 100,
          style: 'width: 800px; display: block;',
        },
        {
          default: () => h(TimelineTracks, { style: 'position: relative; width: 800px; height: 64px;' }, {
            default: () => h(
              KeyframeTrackRoot,
              {
                property: 'scale',
                defaultValue: [
                  { id: 'k1', time: 2, value: 0.5 },
                  { id: 'k2', time: 5, value: 1 },
                ],
                style: 'position: relative; width: 800px; height: 48px;',
              },
              {
                default: () => [
                  h(KeyframeTrackKeyframe, { keyframeId: 'k1' }),
                  h(KeyframeTrackKeyframe, { keyframeId: 'k2' }),
                ],
              },
            ),
          }),
        },
      );
    },
  });

  const mounted = await mountFixture(Harness);
  await nextTick();
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

  const ktRoot = mounted.el.querySelector<HTMLElement>('[data-keyframe-track-root]')!;
  expect(ktRoot.hasAttribute('data-in-timeline')).toBe(true);

  const k1 = mounted.el.querySelector<HTMLElement>('[data-keyframe-id="k1"]')!;
  // 2s * 100px/s = 200px; 24fps timecode = 00:00:02:00
  expect(k1.style.left).toBe('200px');
  expect(k1.getAttribute('aria-valuemax')).toBe('10');
  expect(k1.getAttribute('aria-valuetext')).toContain('00:00:02:00');

  mounted.unmount();
});

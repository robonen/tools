import type { TimelineClipData } from '../index';
import { expect, it } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { mountFixture } from '../../../../test/kit';
import {
  TimelineClip,
  TimelineClipHandle,
  TimelineRoot,
  TimelineTrack,
  TimelineTracks,
} from '../index';

it('ignores external clips v-model writes while a drag mutation is in flight, and trims on pointer drag', async () => {
  const model = ref<TimelineClipData[]>([
    { id: 'c1', trackId: 't1', start: 1, duration: 2 },
    { id: 'c2', trackId: 't2', start: 1, duration: 2 },
  ]);

  const Harness = defineComponent({
    setup() {
      return () => h(
        TimelineRoot,
        {
          tracks: [{ id: 't1' }, { id: 't2' }],
          clips: model.value,
          'onUpdate:clips': (v: TimelineClipData[]) => { model.value = v; },
          defaultPxPerSecond: 100,
          style: 'width: 1000px; display: block;',
        },
        {
          default: () => h(TimelineTracks, { style: 'position: relative; width: 1000px; height: 128px;' }, {
            default: () => ['t1', 't2'].map(tid => h(TimelineTrack, { trackId: tid, key: tid }, {
              default: () => model.value
                .filter(c => c.trackId === tid)
                .map(c => h(TimelineClip, { clipId: c.id, key: c.id }, {
                  default: () => h(TimelineClipHandle, { side: 'end' }),
                })),
            })),
          }),
        },
      );
    },
  });

  const mounted = await mountFixture(Harness);
  await nextTick();

  const c1 = mounted.el.querySelector<HTMLElement>('[data-clip-id="c1"]')!;
  c1.dispatchEvent(new PointerEvent('pointerdown', { button: 0, bubbles: true, clientX: 100, clientY: 10 }));
  c1.dispatchEvent(new PointerEvent('pointermove', { button: 0, buttons: 1, bubbles: true, clientX: 160, clientY: 10 }));
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

  // Clobber attempt mid-drag must be ignored
  model.value = [
    { id: 'c1', trackId: 't1', start: 1, duration: 2 },
    { id: 'c2', trackId: 't2', start: 1, duration: 2 },
  ];
  await nextTick();

  c1.dispatchEvent(new PointerEvent('pointerup', { button: 0, bubbles: true, clientX: 160, clientY: 10 }));
  await nextTick();

  expect(model.value.find(c => c.id === 'c1')!.start).toBeGreaterThan(1);
  mounted.unmount();
});

import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import { clamp } from '../composables/utils';
import {
  getScrollPositionFromPointer,
  getThumbOffsetFromScroll,
  getThumbRatio,
  getThumbSize,
  isScrollingWithinScrollbarBounds,
  toInt,
  useScrollArea,
  useScrollAreaCorner,
  useScrollAreaScrollbar,
  useScrollAreaThumb,
  useScrollAreaViewport,
} from '../index';

describe('scroll-area geometry & composables (logic)', () => {
  it('computes clamp, toInt, thumb ratio/size, scroll-to-thumb offset, and pointer-to-scroll in LTR & RTL', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);

    expect(toInt('14px')).toBe(14);
    expect(toInt('')).toBe(0);
    expect(toInt(undefined)).toBe(0);
    expect(toInt(null)).toBe(0);

    expect(getThumbRatio(100, 100)).toBe(1);
    expect(getThumbRatio(200, 100)).toBe(1);
    expect(getThumbRatio(0, 0)).toBe(1);
    expect(getThumbRatio(50, 200)).toBe(0.25);

    const smallThumbSizes = {
      content: 100_000,
      viewport: 100,
      scrollbar: { size: 100, paddingStart: 0, paddingEnd: 0 },
    };
    expect(getThumbSize(smallThumbSizes)).toBe(18);

    const halfSizes = {
      content: 200,
      viewport: 100,
      scrollbar: { size: 100, paddingStart: 0, paddingEnd: 0 },
    };
    expect(getThumbSize(halfSizes)).toBe(50);

    expect(getThumbOffsetFromScroll(0, halfSizes, 'ltr')).toBe(0);
    expect(getThumbOffsetFromScroll(50, halfSizes, 'ltr')).toBe(25);
    expect(getThumbOffsetFromScroll(100, halfSizes, 'ltr')).toBe(50);

    expect(getThumbOffsetFromScroll(0, halfSizes, 'rtl')).toBe(50);
    expect(getThumbOffsetFromScroll(-100, halfSizes, 'rtl')).toBe(0);

    expect(getScrollPositionFromPointer(25, 25, halfSizes, 'ltr')).toBe(0);
    expect(getScrollPositionFromPointer(50, 25, halfSizes, 'ltr')).toBe(50);
    expect(getScrollPositionFromPointer(75, 25, halfSizes, 'ltr')).toBe(100);
    expect(getScrollPositionFromPointer(50, 0, halfSizes, 'ltr')).toBe(50);

    expect(isScrollingWithinScrollbarBounds(0, 100)).toBe(false);
    expect(isScrollingWithinScrollbarBounds(100, 100)).toBe(false);
    expect(isScrollingWithinScrollbarBounds(50, 100)).toBe(true);
  });

  it('coordinates axis registration, viewport overflow/content minWidth, custom viewport id, and RTL positioning', async () => {
    const dir = shallowRef<'ltr' | 'rtl'>('ltr');
    const type = shallowRef<'hover' | 'always' | 'scroll'>('always');
    const customId = shallowRef<string | undefined>(undefined);
    const showHoriz = shallowRef(false);

    const { result: api, stop } = runComposable(() => {
      const sa = useScrollArea({ type, dir, scrollHideDelay: 250 });
      const vp = useScrollAreaViewport({ scrollArea: sa, id: customId });
      const sbY = useScrollAreaScrollbar({ scrollArea: sa, orientation: 'vertical' });
      const thumbY = useScrollAreaThumb({ scrollbar: sbY });
      const corner = useScrollAreaCorner({ scrollArea: sa });
      return { sa, vp, sbY, thumbY, corner };
    });

    expect(api.sa.dir.value).toBe('ltr');
    expect(api.sa.scrollHideDelay.value).toBe(250);
    expect(api.sa.scrollbarYEnabled.value).toBe(true);
    expect(api.sa.scrollbarXEnabled.value).toBe(false);
    expect(api.vp.parts.viewport.value.style).toEqual({ overflowX: 'hidden', overflowY: 'scroll' });
    // Vertical-only scroll area leaves content style undefined so text-overflow: ellipsis works.
    expect(api.vp.parts.content.value.style).toBeUndefined();
    expect(api.sbY.parts.scrollbar.value['aria-controls']).toBe(api.vp.parts.viewport.value.id);
    expect((api.sbY.parts.scrollbar.value.style as Record<string, unknown>).right).toBe(0);

    customId.value = 'custom-vp';
    dir.value = 'rtl';
    await nextTick();

    expect(api.vp.parts.viewport.value.id).toBe('custom-vp');
    expect(api.sbY.parts.scrollbar.value['aria-controls']).toBe('custom-vp');
    expect((api.sbY.parts.scrollbar.value.style as Record<string, unknown>).left).toBe(0);
    expect((api.sbY.parts.scrollbar.value.style as Record<string, unknown>).right).toBeUndefined();

    // Enable horizontal axis dynamically
    showHoriz.value = true;
    api.sa.setScrollbarXEnabled(true);
    await nextTick();
    expect(api.vp.parts.viewport.value.style).toEqual({ overflowX: 'scroll', overflowY: 'scroll' });
    expect(api.vp.parts.content.value.style).toEqual({ minWidth: 'fit-content', display: 'table' });

    type.value = 'scroll';
    await nextTick();
    expect(api.corner.rendered.value).toBe(false);

    stop();
  });
});

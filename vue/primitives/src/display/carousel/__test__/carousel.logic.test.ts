import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useCarousel, useCarouselIndicator, useCarouselSlide, useCarouselVirtualizer } from '../index';

describe('useCarousel (logic)', () => {
  it('navigates slides, wraps when loop is true, and honors onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();

    const { result, stop } = runComposable(() => {
      const carousel = useCarousel({
        defaultValue: 0,
        loop: true,
        onBeforeChange: (_idx, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      });
      const s0 = useCarouselSlide({ carousel });
      const s1 = useCarouselSlide({ carousel });
      const s2 = useCarouselSlide({ carousel });
      const ind1 = useCarouselIndicator({ carousel, index: 1 });
      return { carousel, s0, s1, s2, ind1 };
    });

    expect(result.carousel.totalCount.value).toBe(3);
    expect(result.carousel.activeIndex.value).toBe(0);
    expect(result.s0.isActive.value).toBe(true);

    result.carousel.prev();
    expect(result.carousel.activeIndex.value).toBe(2);
    expect(result.s2.isActive.value).toBe(true);

    result.carousel.next();
    expect(result.carousel.activeIndex.value).toBe(0);

    result.carousel.scrollTo(1);
    expect(result.ind1.isActive.value).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(3);

    cancelNext.current = true;
    result.carousel.next();
    expect(result.carousel.activeIndex.value).toBe(1);

    stop();
  });

  it('virtualizes 10,000 slides mounting only a small window while keeping totalCount accurate', () => {
    const items = Array.from({ length: 10000 }, (_, i) => `Slide ${i}`);
    const { result, stop } = runComposable(() => {
      const carousel = useCarousel({ defaultValue: 0 });
      const virtualizer = useCarouselVirtualizer({
        carousel,
        items,
        estimateSize: 200,
        overscan: 2,
      });
      return { carousel, virtualizer };
    });

    expect(result.carousel.totalCount.value).toBe(10000);
    expect(result.virtualizer.items.value.length).toBeLessThan(25);
    expect(result.virtualizer.totalSize.value).toBe(2000000);

    result.carousel.scrollTo(4999);
    expect(result.carousel.activeIndex.value).toBe(4999);
    stop();
  });
});

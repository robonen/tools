import { describe, expect, it, vi } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import { useRating, useRatingItem } from '../index';

describe('useRating (logic)', () => {
  it('supports whole/half steps, clearing, hover preview, and onBeforeChange cancel()', () => {
    const cancelNext = { current: false };
    const onChange = vi.fn();

    const { result, stop } = runComposable(() => {
      const rating = useRating({
        defaultValue: 3.5,
        max: 5,
        allowHalf: true,
        onBeforeChange: (_v, details) => {
          if (cancelNext.current)
            details.cancel();
        },
        onChange,
      });
      const star3 = useRatingItem({ rating, index: 3 });
      const star4 = useRatingItem({ rating, index: 4 });
      const star5 = useRatingItem({ rating, index: 5 });
      return { rating, star3, star4, star5 };
    });

    expect(result.star3.state.value).toBe('full');
    expect(result.star4.state.value).toBe('half');
    expect(result.star5.state.value).toBe('empty');

    result.rating.setHover(5);
    expect(result.star5.state.value).toBe('full');
    result.rating.setHover(null);
    expect(result.star5.state.value).toBe('empty');

    result.rating.selectValue(3.5);
    expect(result.rating.value.value).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(1);

    cancelNext.current = true;
    result.rating.setValue(4);
    expect(result.rating.value.value).toBe(0);

    stop();
  });
});

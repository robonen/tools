import { describe, expect, it } from 'vitest';
import { nextTick, shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  histogramMax,
  projectBarHeight,
  projectBars,
  useHistogram,
  useHistogramBars,
} from '../index';

describe('useHistogram (logic)', () => {
  it('computes peak, linear/log normalised heights, and guards divide-by-zero on empty/all-zero bins', () => {
    expect(histogramMax([])).toBe(0);
    expect(histogramMax([0, 0, 0])).toBe(0);
    expect(histogramMax([1, 9, 3])).toBe(9);

    const linear = projectBars([0, 5, 10], 'linear');
    expect(linear[0]).toBe(0);
    expect(linear[1]).toBeCloseTo(0.5, 5);
    expect(linear[2]).toBe(1);

    const log = projectBars([0, 5, 100], 'log');
    expect(log[0]).toBe(0);
    expect(log[2]).toBeCloseTo(1, 5);
    expect(log[1]!).toBeGreaterThan(0.05);

    expect(projectBarHeight(5, 0, 'linear')).toBe(0);
    expect(projectBarHeight(5, 0, 'log')).toBe(0);
    expect(projectBars([0, 0, 0], 'linear')).toEqual([0, 0, 0]);
    expect(projectBars([], 'log')).toEqual([]);
  });

  it('reactively projects single-array and RGB composite records in useHistogram + useHistogramBars', async () => {
    const data = shallowRef<number[] | { r?: number[]; g?: number[]; b?: number[] }>([0, 50, 100]);
    const channel = shallowRef<'l' | 'r' | 'rgb'>('l');

    const { result, stop } = runComposable(() => {
      const histogram = useHistogram({ data, channel });
      const bars = useHistogramBars({ histogram });
      return { histogram, bars };
    });

    expect(result.histogram.hasData.value).toBe(true);
    expect(result.histogram.ariaLabel.value).toBe('Histogram, L');
    expect(result.bars.series.value).toHaveLength(1);
    expect(result.bars.series.value[0]!.heights).toEqual([0, 0.5, 1]);

    data.value = [0, 0, 0];
    await nextTick();
    expect(result.histogram.hasData.value).toBe(false);
    expect(result.histogram.ariaLabel.value).toBe('Histogram, L, no data');
    expect(result.histogram.parts.root.value['data-empty']).toBe('');

    data.value = { r: [10, 20], g: [0, 0], b: [5, 5] };
    channel.value = 'rgb';
    await nextTick();
    expect(result.histogram.hasData.value).toBe(true);
    expect(result.histogram.ariaLabel.value).toBe('Histogram, RGB');
    expect(result.bars.series.value.map(s => s.channel)).toEqual(['r', 'g', 'b']);

    stop();
  });
});

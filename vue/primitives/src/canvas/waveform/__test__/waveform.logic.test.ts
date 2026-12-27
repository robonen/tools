import type { WaveformRegionData } from '../index';
import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  buildBars,
  buildPathPoints,
  countBars,
  resamplePeaks,
  useWaveform,
} from '../index';

describe('useWaveform & peak resampling math (logic)', () => {
  it('countBars, resamplePeaks (ratio & signed rectification), buildBars, and buildPathPoints handle all edge cases', () => {
    expect(countBars(300, 2, 1)).toBe(100);
    expect(countBars(120, 4, 2)).toBe(20);
    expect(countBars(0, 2, 1)).toBe(0);
    expect(countBars(-10, 2, 1)).toBe(0);

    expect(resamplePeaks([0.1, 0.9, 0.2, 0.3, 0.4, 0.5, 0.1, 0.2], 2, false)).toEqual([0.9, 0.5]);
    expect(resamplePeaks([-0.8, 0.2, -0.1, 0.3], 2, true)).toEqual([0.8, 0.3]);
    expect(resamplePeaks([0.4, 1.5, 0.2, 0.6], 2, false)).toEqual([1, 0.6]);
    expect(resamplePeaks([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8], 2, false, 4, 8)).toEqual([0.6, 0.8]);
    expect(resamplePeaks([], 4, false)).toEqual([]);
    expect(resamplePeaks([1, 2, 3], 3, false, 2, 2)).toEqual([0, 0, 0]);

    const bars = buildBars(Array.from({ length: 50 }, (_, i) => i / 50), 300, 2, 1, false);
    expect(bars).toHaveLength(100);
    expect(bars.every(b => b.width === 2 && b.height >= 0 && b.height <= 1)).toBe(true);
    expect(buildBars([0.5, 0.6], 0, 2, 1, false)).toEqual([]);

    const pts = buildPathPoints([1, 0], 100, 40, 2, false);
    expect(pts[0]!.y).toBeCloseTo(0);
    expect(pts[1]!.y).toBeCloseTo(20);
    expect(buildPathPoints([0.5], 0, 40, 8, false)).toEqual([]);
  });

  it('supports controlled currentTime & regions refs, seek clamping, region CRUD, cancel(), and reset()', () => {
    let blockSeek = false;
    const currentTime = shallowRef(10);
    const regions = shallowRef<WaveformRegionData[]>([{ id: 'r1', start: 20, end: 40 }]);

    const { result, stop } = runComposable(() =>
      useWaveform({
        peaks: [0.2, 0.8, 0.4],
        duration: 100,
        currentTime,
        regions,
        defaultCurrentTime: 10,
        defaultRegions: [{ id: 'r1', start: 20, end: 40 }],
        onBeforeTimeChange: (_t, details) => {
          if (blockSeek)
            details.cancel();
        },
      }));

    result.seek(250);
    expect(currentTime.value).toBe(100);

    blockSeek = true;
    result.seek(50);
    expect(currentTime.value).toBe(100);
    blockSeek = false;

    const r2 = result.addRegion({ start: 80, end: 60, label: 'Swapped' });
    expect(regions.value).toHaveLength(2);
    expect(regions.value[1]!.start).toBe(60);
    expect(regions.value[1]!.end).toBe(80);

    result.updateRegion('r1', { start: 15, end: 45 });
    expect(regions.value[0]!.start).toBe(15);

    result.removeRegion(r2);
    expect(regions.value).toHaveLength(1);

    result.reset();
    expect(currentTime.value).toBe(10);
    expect(regions.value).toEqual([{ id: 'r1', start: 20, end: 40 }]);

    stop();
  });
});

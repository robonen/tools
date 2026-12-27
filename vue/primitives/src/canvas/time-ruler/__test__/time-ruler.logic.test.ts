import { describe, expect, it } from 'vitest';
import { shallowRef } from 'vue';
import { runComposable } from '../../../../test/kit/composable';
import {
  formatTimeForMode,
  modeToTickKind,
  tickFormatFor,
  useTimeRuler,
} from '../index';

describe('useTimeRuler & time formatting (logic)', () => {
  it('formats seconds, SMPTE timecode, and frame numbers accurately', () => {
    expect(modeToTickKind('seconds')).toBe('time');
    expect(modeToTickKind('timecode')).toBe('timecode');
    expect(modeToTickKind('frames')).toBe('timecode');

    expect(formatTimeForMode(0, 'seconds', 30)).toBe('0:00');
    expect(formatTimeForMode(75, 'seconds', 30)).toBe('1:15');
    expect(formatTimeForMode(3661, 'seconds', 30)).toBe('1:01:01');

    expect(formatTimeForMode(1.5, 'timecode', 30)).toBe('00:00:01:15');
    expect(formatTimeForMode(61, 'timecode', 30)).toBe('00:01:01:00');

    expect(formatTimeForMode(2, 'frames', 30)).toBe('60');
    expect(tickFormatFor('seconds', 30)).toBeUndefined();
    expect(tickFormatFor('frames', 30)?.(2)).toBe('60');
  });

  it('supports controlled offset & zoom refs, min/max zoom clamping, cancel(), and reset()', () => {
    let blockZoom = false;
    const offset = shallowRef(0);
    const zoom = shallowRef(100);

    const { result, stop } = runComposable(() =>
      useTimeRuler({
        offset,
        zoom,
        defaultOffset: 0,
        defaultZoom: 100,
        duration: 600,
        minZoom: 50,
        maxZoom: 300,
        onBeforeZoomChange: (_z, details) => {
          if (blockZoom)
            details.cancel();
        },
      }));

    result.setOffset(12.5);
    expect(offset.value).toBe(12.5);

    // Negative offset clamped to 0
    result.setOffset(-20);
    expect(offset.value).toBe(0);

    result.setZoom(999);
    expect(zoom.value).toBe(300);

    blockZoom = true;
    expect(result.setZoom(80)).toBe(false);
    expect(zoom.value).toBe(300);
    blockZoom = false;

    result.setZoom(10);
    expect(zoom.value).toBe(50);

    result.reset();
    expect(offset.value).toBe(0);
    expect(zoom.value).toBe(100);

    stop();
  });
});

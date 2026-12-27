import type { KeyframeTrackKeyframeData } from '../index';
import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import {
  DEFAULT_KEYFRAME_EASING,
  clampKeyframeTime,
  defaultKeyframeValueText,
  sampleKeyframes,
  snapTimeToFrame,
  sortKeyframes,
  useKeyframeTrack,
} from '../index';

function kf(id: string, time: number, value: number, easing?: [number, number, number, number]): KeyframeTrackKeyframeData {
  return easing ? { id, time, value, easing } : { id, time, value };
}

describe('keyframe-track pure utilities', () => {
  it('sorts ascending by time without mutating input and breaks ties on id', () => {
    const input = [kf('b', 2, 1), kf('a', 0, 0), kf('c', 1, 0.5)];
    const sorted = sortKeyframes(input);
    expect(sorted.map(k => k.id)).toEqual(['a', 'c', 'b']);
    expect(input.map(k => k.id)).toEqual(['b', 'a', 'c']);
    expect(sortKeyframes([kf('z', 1, 0), kf('a', 1, 1)]).map(k => k.id)).toEqual(['a', 'z']);
  });

  it('samples keyframes with linear and cubic-bezier easing, holding constant outside bounds', () => {
    expect(sampleKeyframes([], 5)).toBe(0);
    expect(sampleKeyframes([kf('a', 2, 0.7)], 100)).toBe(0.7);

    const linear = [kf('a', 0, 0, [...DEFAULT_KEYFRAME_EASING] as [number, number, number, number]), kf('b', 2, 1)];
    expect(sampleKeyframes(linear, -1)).toBe(0);
    expect(sampleKeyframes(linear, 10)).toBe(1);
    expect(sampleKeyframes(linear, 1)).toBeCloseTo(0.5, 6);

    const easeIn = [kf('a', 0, 0, [0.42, 0, 1, 1]), kf('b', 2, 1)];
    expect(sampleKeyframes(easeIn, 1)).toBeLessThan(0.5);

    const easeOut = [kf('a', 0, 0, [0, 0, 0.58, 1]), kf('b', 2, 1)];
    expect(sampleKeyframes(easeOut, 1)).toBeGreaterThan(0.5);
  });

  it('clamps keyframe time against bounds and neighbours, quantizes frames, and formats valuetext', () => {
    const ks = [kf('a', 0, 0), kf('b', 1, 0), kf('c', 2, 0)];
    expect(clampKeyframeTime(ks, 1, -5, { allowOverlap: true, minTimeBetween: 0 })).toBe(0);
    expect(clampKeyframeTime(ks, 1, 99, { allowOverlap: true, minTimeBetween: 0, duration: 2 })).toBe(2);
    expect(clampKeyframeTime(ks, 1, 5, { allowOverlap: false, minTimeBetween: 0.25 })).toBe(1.75);
    expect(clampKeyframeTime(ks, 1, -5, { allowOverlap: false, minTimeBetween: 0.25 })).toBe(0.25);

    expect(snapTimeToFrame(0.51, 30)).toBeCloseTo(15 / 30, 6);
    expect(snapTimeToFrame(1.234, 0)).toBe(1.234);

    expect(defaultKeyframeValueText(0.5, 'opacity')).toBe('opacity 0.5');
    expect(defaultKeyframeValueText(0.5)).toBe('0.5');
  });
});

describe('useKeyframeTrack headless logic', () => {
  it('runs inside runComposable without DOM and supports add, move, setEasing, remove, and sampling', () => {
    const { result: api, stop } = runComposable(() =>
      useKeyframeTrack({
        defaultValue: [kf('a', 0, 0), kf('b', 2, 1)],
        property: 'opacity',
        duration: 2,
        fps: 30,
        agent: false,
      }));

    expect(api.sampleAt(1)).toBeCloseTo(0.5, 5);
    expect(api.getValueCurve(5)).toHaveLength(5);

    api.setEasing('a', [0.42, 0, 1, 1]);
    expect(api.sampleAt(1)).toBeLessThan(0.5);

    const added = api.addKeyframe(1, 0.8)!;
    expect(api.keyframes.value).toHaveLength(3);
    expect(api.sampleAt(1)).toBeCloseTo(0.8, 5);

    api.moveKeyframe(added, 1.5, 0.6, false);
    expect(api.keyframes.value.find(k => k.id === added)?.time).toBeCloseTo(1.5, 5);

    api.removeKeyframe(added);
    expect(api.keyframes.value).toHaveLength(2);

    stop();
  });
});

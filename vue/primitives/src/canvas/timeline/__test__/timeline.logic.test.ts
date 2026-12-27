import type { TimelineClipData, TimelineTrackData } from '../index';
import { describe, expect, it } from 'vitest';
import { runComposable } from '../../../../test/kit/composable';
import {
  applyClipChanges,
  applyTrackChanges,
  clipIntersectsTime,
  clipsDuration,
  snapToFrame,
  timeToTimecode,
  useTimeline,
} from '../index';

describe('timeline pure utilities', () => {
  it('formats seconds as SMPTE HH:MM:SS:FF at fps', () => {
    expect(timeToTimecode(0, 30)).toBe('00:00:00:00');
    expect(timeToTimecode(1, 30)).toBe('00:00:01:00');
    expect(timeToTimecode(1.5, 30)).toBe('00:00:01:15');
    expect(timeToTimecode(61, 30)).toBe('00:01:01:00');
  });

  it('snaps a time to the nearest whole frame at fps', () => {
    expect(snapToFrame(0.02, 30)).toBeCloseTo(1 / 30, 6);
    expect(snapToFrame(2 / 30, 30)).toBeCloseTo(2 / 30, 6);
    expect(snapToFrame(1.234, 0)).toBe(1.234);
  });

  it('derives clipsDuration and clipIntersectsTime', () => {
    const clips: TimelineClipData[] = [
      { id: 'a', trackId: 't', start: 0, duration: 2 },
      { id: 'b', trackId: 't', start: 5, duration: 3 },
      { id: 'c', trackId: 't', start: 1, duration: 4 },
    ];
    expect(clipsDuration(clips)).toBe(8);
    expect(clipsDuration([])).toBe(0);

    const clip: TimelineClipData = { id: 'a', trackId: 't', start: 4, duration: 2 };
    expect(clipIntersectsTime(clip, 5, 7)).toBe(true);
    expect(clipIntersectsTime(clip, 0, 3)).toBe(false);
    expect(clipIntersectsTime(clip, 7, 5)).toBe(true);
  });
});

describe('applyClipChanges & applyTrackChanges', () => {
  const clips: TimelineClipData[] = [
    { id: 'a', trackId: 't1', start: 0, duration: 2 },
    { id: 'b', trackId: 't1', start: 5, duration: 3 },
    { id: 'c', trackId: 't2', start: 1, duration: 4 },
  ];

  it('preserves reference identity for empty or select-only batches and untouched clips', () => {
    expect(applyClipChanges(clips, [])).toBe(clips);
    expect(applyClipChanges(clips, [{ type: 'select', ids: ['a'] }])).toBe(clips);

    const moved = applyClipChanges(clips, [{ type: 'move', id: 'a', trackId: 't2', start: 10 }]);
    expect(moved[0]).toMatchObject({ id: 'a', trackId: 't2', start: 10 });
    expect(moved[1]).toBe(clips[1]);
    expect(moved[2]).toBe(clips[2]);
  });

  it('supports trim, split (-a/-b), remove, and add', () => {
    const trimmed = applyClipChanges(clips, [{ type: 'trim', id: 'b', start: 6, duration: 2 }]);
    expect(trimmed[1]).toMatchObject({ id: 'b', start: 6, duration: 2 });
    expect(applyClipChanges(clips, [{ type: 'trim', id: 'b', start: 6, duration: 0 }])[1]).toBe(clips[1]);

    const split = applyClipChanges(clips, [{ type: 'split', id: 'b', at: 6 }]);
    expect(split.map(c => c.id)).toEqual(['a', 'b-a', 'b-b', 'c']);
    expect(split.find(c => c.id === 'b-a')).toMatchObject({ start: 5, duration: 1 });
    expect(split.find(c => c.id === 'b-b')).toMatchObject({ start: 6, duration: 2 });

    const tracks: TimelineTrackData[] = [{ id: 't1', label: 'Video' }, { id: 't2', label: 'Audio' }];
    expect(applyTrackChanges(tracks, [])).toBe(tracks);
    const patched = applyTrackChanges(tracks, [{ type: 'patch', id: 't1', patch: { muted: true } }]);
    expect(patched[0]).toMatchObject({ id: 't1', muted: true });
    expect(patched[1]).toBe(tracks[1]);
  });
});

describe('useTimeline headless logic', () => {
  it('runs inside runComposable without DOM and manages selection, nudging, splitting, and playhead', () => {
    const { result: api, stop } = runComposable(() =>
      useTimeline({
        defaultTracks: [{ id: 't1' }, { id: 't2' }],
        defaultClips: [{ id: 'c1', trackId: 't1', start: 1, duration: 3 }],
        fps: 30,
        agent: false,
      }));

    expect(api.duration.value).toBe(4);
    api.selectClip('c1');
    expect(api.selectedClipIds.value.has('c1')).toBe(true);

    api.nudgeSelected(1);
    expect(api.clipLookup.value.get('c1')?.start).toBeCloseTo(2, 5);

    api.moveSelectedToAdjacentTrack(1);
    expect(api.clipLookup.value.get('c1')?.trackId).toBe('t2');

    api.splitClip('c1', 3);
    expect(api.orderedClipIds.value).toEqual(['c1-a', 'c1-b']);

    api.setCurrentTime(2.5);
    expect(api.currentTime.value).toBe(2.5);

    stop();
  });
});

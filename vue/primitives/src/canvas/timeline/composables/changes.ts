import type { TimelineClip, TimelineTrack } from './utils';

/**
 * A granular track mutation, emitted via `@tracks-change` so a controlled
 * consumer can fold flag toggles (mute/lock/solo) and height resizes into its
 * own `tracks` array.
 */
export type TimelineTrackChange =
  | { type: 'patch'; id: string; patch: Partial<TimelineTrack> }
  | { type: 'remove'; id: string }
  | { type: 'add'; track: TimelineTrack; index?: number };

/**
 * Apply a batch of track changes to a tracks array, returning a new array (and
 * new objects only for changed tracks). Returns the same reference when empty.
 */
export function applyTrackChanges(
  tracks: TimelineTrack[],
  changes: TimelineTrackChange[],
): TimelineTrack[] {
  if (changes.length === 0) return tracks;

  const byId = new Map(tracks.map(t => [t.id, t]));
  const removed = new Set<string>();
  const added: Array<{ item: TimelineTrack; index?: number }> = [];

  for (const change of changes) {
    switch (change.type) {
      case 'patch': {
        const track = byId.get(change.id);
        if (track) byId.set(change.id, { ...track, ...change.patch });
        break;
      }
      case 'remove':
        removed.add(change.id);
        break;
      case 'add':
        added.push({ item: change.track, index: change.index });
        break;
    }
  }

  const result = tracks
    .filter(t => !removed.has(t.id))
    .map(t => byId.get(t.id) ?? t);

  for (const { item, index } of added) {
    if (index === undefined || index >= result.length) result.push(item);
    else result.splice(index, 0, item);
  }

  return result;
}

/**
 * A granular clip mutation. `applyClipChanges` is the controlled-mode reducer:
 * bind `@clips-change` and fold the batch into your own `clips` array (mirrors
 * the flow `applyNodeChanges` reducer pattern). Every variant is immutable —
 * only touched clips get a new object so per-clip computeds stay effective.
 */
export type TimelineClipChange<Data = unknown> =
  | { type: 'move'; id: string; trackId: string; start: number }
  | { type: 'trim'; id: string; start: number; duration: number }
  | { type: 'split'; id: string; at: number }
  | { type: 'remove'; id: string }
  | { type: 'add'; clip: TimelineClip<Data>; index?: number }
  | { type: 'select'; ids: string[] };

const SPLIT_LEFT = '-a';
const SPLIT_RIGHT = '-b';

/**
 * Apply a batch of clip changes to a clips array, returning a new array (and new
 * objects only for changed clips — untouched clips keep identity). Returns the
 * same array reference when `changes` is empty or contains only `select` no-ops.
 */
export function applyClipChanges<Data = unknown>(
  clips: Array<TimelineClip<Data>>,
  changes: Array<TimelineClipChange<Data>>,
): Array<TimelineClip<Data>> {
  if (changes.length === 0) return clips;

  const byId = new Map(clips.map(c => [c.id, c]));
  const removed = new Set<string>();
  const added: Array<{ item: TimelineClip<Data>; index?: number }> = [];
  const splits = new Map<string, [TimelineClip<Data>, TimelineClip<Data>]>();
  let mutated = false;

  for (const change of changes) {
    switch (change.type) {
      case 'move': {
        const clip = byId.get(change.id);
        if (clip) {
          byId.set(change.id, { ...clip, start: change.start, trackId: change.trackId });
          mutated = true;
        }
        break;
      }
      case 'trim': {
        const clip = byId.get(change.id);
        if (clip && change.duration > 0) {
          byId.set(change.id, { ...clip, start: change.start, duration: change.duration });
          mutated = true;
        }
        break;
      }
      case 'split': {
        const clip = byId.get(change.id);
        if (!clip) break;
        const cut = change.at;
        const leftDur = cut - clip.start;
        const rightDur = clip.start + clip.duration - cut;
        if (leftDur <= 0 || rightDur <= 0) break;
        const left: TimelineClip<Data> = { ...clip, id: `${clip.id}${SPLIT_LEFT}`, start: clip.start, duration: leftDur };
        const right: TimelineClip<Data> = { ...clip, id: `${clip.id}${SPLIT_RIGHT}`, start: cut, duration: rightDur };
        splits.set(change.id, [left, right]);
        mutated = true;
        break;
      }
      case 'remove':
        if (byId.has(change.id)) {
          removed.add(change.id);
          mutated = true;
        }
        break;
      case 'add':
        added.push({ item: change.clip, index: change.index });
        mutated = true;
        break;
      case 'select':
        break;
    }
  }

  if (!mutated) return clips;

  const result: Array<TimelineClip<Data>> = [];
  for (const clip of clips) {
    if (removed.has(clip.id)) continue;
    const split = splits.get(clip.id);
    if (split) {
      result.push(split[0], split[1]);
      continue;
    }
    result.push(byId.get(clip.id) ?? clip);
  }

  for (const { item, index } of added) {
    if (index === undefined || index >= result.length) result.push(item);
    else result.splice(index, 0, item);
  }

  return result;
}

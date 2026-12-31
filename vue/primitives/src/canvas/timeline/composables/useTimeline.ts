import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef, WritableComputedRef } from 'vue';
import type { Part } from '../../../core/parts';
import type { Tick } from '../../../internal/scale';
import type { SnapTarget, UseSnappingReturn } from '../../../internal/snapping';
import type { TimeRulerMode } from '../../time-ruler';
import type { TimelineClipChange, TimelineTrackChange } from './changes';
import type { TimelineMarqueeRect } from './context';
import type { TimelineClip, TimelineDirection, TimelineMarker, TimelineTrack } from './utils';
import { capturePointer, getActiveElement, releasePointer } from '@robonen/platform/browsers';
import { isClient } from '@robonen/platform/multi';
import { clamp, round } from '@robonen/stdlib';
import { useControllable, useElementSize, useEventListener, useKeymap } from '@robonen/vue';
import { computed, nextTick, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { useScale } from '../../../internal/scale';
import { edgeTargets, gridTargets, pointTargets, useSnapping } from '../../../internal/snapping';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useId } from '../../../utilities/config-provider/useId';
import { provideTimeRulerContext, useTimeRuler } from '../../time-ruler';
import {
  injectTimelineClipContext,
  injectTimelineContext,
  injectTimelineTrackContext,
  provideTimelineClipContext,
  provideTimelineContext,
  provideTimelineTrackContext,
} from './context';
import { clipIntersectsTime, clipsDuration, snapToFrame as snapToFrameUtil, timeToTimecode } from './utils';

export interface UseTimelineOptions {
  tracks?: MaybeRefOrGetter<TimelineTrack[] | undefined>;
  defaultTracks?: MaybeRefOrGetter<TimelineTrack[] | undefined>;
  onUpdateTracks?: (tracks: TimelineTrack[]) => void;

  clips?: MaybeRefOrGetter<TimelineClip[] | undefined>;
  defaultClips?: MaybeRefOrGetter<TimelineClip[] | undefined>;
  onUpdateClips?: (clips: TimelineClip[]) => void;

  markers?: MaybeRefOrGetter<TimelineMarker[] | undefined>;
  defaultMarkers?: MaybeRefOrGetter<TimelineMarker[] | undefined>;
  onUpdateMarkers?: (markers: TimelineMarker[]) => void;

  currentTime?: MaybeRefOrGetter<number | undefined>;
  defaultCurrentTime?: MaybeRefOrGetter<number | undefined>;
  onUpdateCurrentTime?: (time: number) => void;

  offset?: MaybeRefOrGetter<number | undefined>;
  defaultOffset?: MaybeRefOrGetter<number | undefined>;
  onUpdateOffset?: (offset: number) => void;

  pxPerSecond?: MaybeRefOrGetter<number | undefined>;
  defaultPxPerSecond?: MaybeRefOrGetter<number | undefined>;
  onUpdatePxPerSecond?: (pxPerSecond: number) => void;

  selectedClipIds?: MaybeRefOrGetter<string[] | undefined>;
  defaultSelectedClipIds?: MaybeRefOrGetter<string[] | undefined>;
  onUpdateSelectedClipIds?: (ids: string[]) => void;

  duration?: MaybeRefOrGetter<number | undefined>;
  minPxPerSecond?: MaybeRefOrGetter<number | undefined>;
  maxPxPerSecond?: MaybeRefOrGetter<number | undefined>;
  fps?: MaybeRefOrGetter<number | undefined>;
  snapStep?: MaybeRefOrGetter<number | undefined>;
  snapping?: MaybeRefOrGetter<boolean | undefined>;
  snapThresholdPx?: MaybeRefOrGetter<number | undefined>;
  trackHeight?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  dir?: MaybeRefOrGetter<TimelineDirection | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  agent?: boolean;

  onClipsChange?: (changes: TimelineClipChange[]) => void;
  onTracksChange?: (changes: TimelineTrackChange[]) => void;
  onClipCommit?: (ids: string[]) => void;
  onScrubCommit?: (time: number) => void;
  onSelectionChange?: (ids: string[]) => void;
}

export interface UseTimelineReturn {
  timelineId: string;
  element: Readonly<ShallowRef<HTMLElement | null>>;
  viewportEl: ShallowRef<HTMLElement | null>;
  marquee: ShallowRef<TimelineMarqueeRect | null>;

  offset: WritableComputedRef<number>;
  pxPerSecond: WritableComputedRef<number>;
  currentTime: WritableComputedRef<number>;
  duration: ComputedRef<number>;
  fps: ComputedRef<number>;
  trackHeight: ComputedRef<number>;
  viewportWidth: ComputedRef<number>;
  snapping: ComputedRef<boolean>;
  disabled: ComputedRef<boolean>;
  direction: ComputedRef<TimelineDirection>;

  scale: (seconds: number) => number;
  invert: (px: number) => number;
  snapToFrame: (seconds: number) => number;
  formatTimecode: (seconds: number) => string;

  trackLookup: ShallowRef<Map<string, TimelineTrack>>;
  clipLookup: ShallowRef<Map<string, TimelineClip>>;
  markerLookup: ShallowRef<Map<string, TimelineMarker>>;
  trackIds: ComputedRef<string[]>;
  orderedClipIds: ComputedRef<string[]>;
  orderedMarkerIds: ComputedRef<string[]>;
  tabStopClipId: ComputedRef<string | undefined>;
  selectedClipIds: ShallowRef<Set<string>>;

  snapEngine: UseSnappingReturn;
  snapTime: (seconds: number, exclude?: string | Set<string>) => number;

  isMutating: Readonly<Ref<boolean>>;
  draggingClipId: Readonly<Ref<string | null>>;

  patchTrack: (id: string, patch: Partial<TimelineTrack>) => void;
  addClip: (clip: TimelineClip) => void;
  updateClip: (id: string, patch: Partial<TimelineClip>) => void;
  removeClip: (id: string) => void;
  splitClip: (id: string, at: number) => void;
  moveClip: (id: string, start: number, trackId: string, mutating: boolean) => void;
  trimClip: (id: string, start: number, duration: number, mutating: boolean) => void;
  commitMutation: () => void;
  nudgeSelected: (deltaSeconds: number) => void;
  moveSelectedToAdjacentTrack: (direction: 1 | -1) => void;
  removeSelected: () => void;

  setCurrentTime: (seconds: number, scrubbing?: boolean) => void;
  commitScrub: () => void;
  setZoom: (zoom: number) => void;

  selectClip: (id: string, additive?: boolean) => void;
  setSelection: (ids: string[]) => void;
  clearSelection: () => void;

  registerClipEl: (id: string, el: HTMLElement | null) => void;
  unregisterClipEl: (id: string) => void;
  registerMarkerEl: (id: string, el: HTMLElement | null) => void;
  unregisterMarkerEl: (id: string) => void;
  focusAdjacentClip: (fromId: string, direction: 1 | -1) => void;
  focusClip: (id: string) => void;

  parts: {
    root: Part;
  };
}

/**
 * Headless multi-track timeline engine (tracks, clips, markers, playhead, frame
 * snapping, marquee selection, and roving keyboard navigation).
 */
export function useTimeline(options: UseTimelineOptions = {}): UseTimelineReturn {
  const timelineId = useId(undefined, 'timeline').value;
  const direction = useDirection(() => toValue(options.dir));
  const element = useElement<HTMLElement>();
  const viewportEl = shallowRef<HTMLElement | null>(null);

  const minZoom = computed(() => Math.max(1e-3, toValue(options.minPxPerSecond) ?? 2));
  const maxZoom = computed(() => Math.max(minZoom.value, toValue(options.maxPxPerSecond) ?? 2000));
  const fps = computed(() => toValue(options.fps) ?? 30);
  const trackHeight = computed(() => toValue(options.trackHeight) ?? 64);
  const snapping = computed(() => toValue(options.snapping) ?? true);
  const snapThresholdPx = computed(() => toValue(options.snapThresholdPx) ?? 8);
  const disabled = computed(() => Boolean(toValue(options.disabled)));

  const tracksModel = useControllable<TimelineTrack[]>({
    value: () => toValue(options.tracks),
    defaultValue: (toValue(options.defaultTracks) ?? []).map(t => ({ ...t })),
    onChange: next => options.onUpdateTracks?.(next),
  });

  const clipsModel = useControllable<TimelineClip[]>({
    value: () => toValue(options.clips),
    defaultValue: (toValue(options.defaultClips) ?? []).map(c => ({ ...c })),
    onChange: next => options.onUpdateClips?.(next),
  });

  const markersModel = useControllable<TimelineMarker[]>({
    value: () => toValue(options.markers),
    defaultValue: (toValue(options.defaultMarkers) ?? []).map(m => ({ ...m })),
    onChange: next => options.onUpdateMarkers?.(next),
  });

  const currentTimeModel = useControllable<number>({
    value: () => toValue(options.currentTime),
    defaultValue: toValue(options.defaultCurrentTime) ?? 0,
    onChange: next => options.onUpdateCurrentTime?.(next),
  });

  const currentTime = computed<number>({
    get: () => currentTimeModel.value.value,
    set: (next) => { currentTimeModel.set(next); },
  });

  const offsetModel = useControllable<number>({
    value: () => toValue(options.offset),
    defaultValue: toValue(options.defaultOffset) ?? 0,
    onChange: next => options.onUpdateOffset?.(next),
  });

  const offset = computed<number>({
    get: () => offsetModel.value.value,
    set: (next) => { offsetModel.set(next); },
  });

  const pxPerSecondModel = useControllable<number>({
    value: () => {
      const z = toValue(options.pxPerSecond);
      return z === undefined ? undefined : clamp(z, minZoom.value, maxZoom.value);
    },
    defaultValue: clamp(toValue(options.defaultPxPerSecond) ?? 100, minZoom.value, maxZoom.value),
    onChange: next => options.onUpdatePxPerSecond?.(next),
  });

  const pxPerSecond = computed<number>({
    get: () => clamp(pxPerSecondModel.value.value, minZoom.value, maxZoom.value),
    set: (next) => {
      pxPerSecondModel.set(clamp(next, minZoom.value, maxZoom.value));
    },
  });

  const selectedModel = useControllable<string[]>({
    value: () => toValue(options.selectedClipIds),
    defaultValue: (toValue(options.defaultSelectedClipIds) ?? []).slice(),
    onChange: next => options.onUpdateSelectedClipIds?.(next),
  });

  const { width: rootWidth } = useElementSize(element.el);
  const { width: vpWidth } = useElementSize(viewportEl);
  const viewportWidth = computed(() => vpWidth.value || rootWidth.value);

  const trackLookup = shallowRef(new Map<string, TimelineTrack>());
  const clipLookup = shallowRef(new Map<string, TimelineClip>());
  const markerLookup = shallowRef(new Map<string, TimelineMarker>());
  const selectedClipIds = shallowRef(new Set<string>(selectedModel.value.value ?? []));
  const marquee = shallowRef<TimelineMarqueeRect | null>(null);

  const isMutating = shallowRef(false);
  const draggingClipId = shallowRef<string | null>(null);
  const dirtyClipIds = new Set<string>();

  function reconcileTracks(): void {
    const arr = tracksModel.value.value ?? [];
    const map = trackLookup.value;
    const seen = new Set<string>();
    for (const t of arr) {
      seen.add(t.id);
      map.set(t.id, t);
    }
    for (const id of map.keys()) {
      if (!seen.has(id)) map.delete(id);
    }
    triggerRef(trackLookup);
  }

  function reconcileClips(): void {
    if (isMutating.value) return;
    const arr = clipsModel.value.value ?? [];
    const map = clipLookup.value;
    const seen = new Set<string>();
    for (const c of arr) {
      seen.add(c.id);
      map.set(c.id, c);
    }
    for (const id of map.keys()) {
      if (!seen.has(id)) map.delete(id);
    }
    triggerRef(clipLookup);
  }

  function reconcileMarkers(): void {
    const arr = markersModel.value.value ?? [];
    const map = markerLookup.value;
    const seen = new Set<string>();
    for (const m of arr) {
      seen.add(m.id);
      map.set(m.id, m);
    }
    for (const id of map.keys()) {
      if (!seen.has(id)) map.delete(id);
    }
    triggerRef(markerLookup);
  }

  watch(tracksModel.value, reconcileTracks, { immediate: true });
  watch(clipsModel.value, reconcileClips, { immediate: true });
  watch(markersModel.value, reconcileMarkers, { immediate: true });

  watch(selectedModel.value, (ids) => {
    if (isMutating.value) return;
    const next = ids ?? [];
    const cur = selectedClipIds.value;
    if (next.length === cur.size && next.every(id => cur.has(id))) return;
    selectedClipIds.value = new Set(next);
  }, { deep: true });

  const trackIds = computed(() => (tracksModel.value.value ?? []).map(t => t.id));

  const orderedClipIds = computed(() => {
    const arr = [...clipLookup.value.values()];
    arr.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
    return arr.map(c => c.id);
  });

  const orderedMarkerIds = computed(() => {
    const arr = [...markerLookup.value.values()];
    arr.sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
    return arr.map(m => m.id);
  });

  const tabStopClipId = computed<string | undefined>(() => {
    const order = orderedClipIds.value;
    const sel = selectedClipIds.value;
    if (sel.size > 0) {
      for (const id of order) {
        if (sel.has(id)) return id;
      }
    }
    return order[0];
  });

  const duration = computed(() => {
    const explicit = toValue(options.duration);
    if (explicit !== undefined && explicit > 0) return explicit;
    let max = clipsDuration(clipLookup.value.values());
    for (const m of markerLookup.value.values()) {
      if (m.time > max) max = m.time;
    }
    if (currentTime.value > max) max = currentTime.value;
    return max;
  });

  const effectivePxPerSecond = computed(() => Math.max(pxPerSecond.value, 1e-6));
  const visibleStart = computed(() => offset.value);
  const visibleEnd = computed(() => offset.value + viewportWidth.value / effectivePxPerSecond.value);
  const isRtl = computed(() => direction.value === 'rtl');

  const { scale, invert: rawInvert } = useScale({
    domain: () => [visibleStart.value, visibleEnd.value] as const,
    range: () => [0, viewportWidth.value] as const,
    rtl: () => isRtl.value,
    tickKind: 'none',
  });

  function invert(px: number): number {
    if (viewportWidth.value <= 0) return 0;
    return rawInvert(px);
  }

  const effectiveSnapStep = computed(() => {
    const explicit = toValue(options.snapStep);
    if (explicit !== undefined && explicit > 0) return explicit;
    return fps.value > 0 ? 1 / fps.value : 1;
  });

  function snapFrame(seconds: number): number {
    return snapToFrameUtil(seconds, fps.value);
  }

  function formatTimecode(seconds: number): string {
    return timeToTimecode(seconds, fps.value);
  }

  const project = (v: number): number => scale(v);

  const clipEdgeTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value) return [];
    const rects = [...clipLookup.value.values()].map(c => ({
      left: c.start,
      right: c.start + c.duration,
      top: 0,
      bottom: 0,
      id: c.id,
    }));
    return edgeTargets(rects, 'x', project);
  });

  const playheadTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value) return [];
    return pointTargets([currentTime.value], 'playhead', 'x', project, ['__playhead__']);
  });

  const markerPointTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value) return [];
    const markerVals = [...markerLookup.value.values()];
    return pointTargets(
      markerVals.map(m => m.time),
      'marker',
      'x',
      project,
      markerVals.map(m => m.id),
    );
  });

  const gridSnapTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value) return [];
    return gridTargets(visibleStart.value, visibleEnd.value, effectiveSnapStep.value, project, 'x');
  });

  const snapTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value) return [];
    return [
      ...clipEdgeTargets.value,
      ...playheadTargets.value,
      ...markerPointTargets.value,
      ...gridSnapTargets.value,
    ];
  });

  const snapEngine = useSnapping({
    enabled: () => snapping.value && !disabled.value && viewportWidth.value > 0,
    thresholdPx: () => snapThresholdPx.value,
    axis: 'x',
    project: (value: number) => scale(value),
    targets: () => snapTargets.value,
    priority: { order: ['playhead', 'marker', 'edge', 'center', 'grid'], relaxPx: 4 },
  });

  function snapTime(seconds: number, exclude?: string | Set<string>): number {
    if (!snapping.value || disabled.value || viewportWidth.value <= 0) return seconds;
    return snapEngine.snap1d(seconds, { exclude }).value;
  }

  function patchTrack(id: string, patch: Partial<TimelineTrack>): void {
    if (disabled.value) return;
    const track = trackLookup.value.get(id);
    if (!track) return;
    trackLookup.value.set(id, { ...track, ...patch });
    triggerRef(trackLookup);
    tracksModel.set((tracksModel.value.value ?? []).map(t => (t.id === id ? { ...t, ...patch } : t)));
    options.onTracksChange?.([{ type: 'patch', id, patch }]);
  }

  function setClip(id: string, next: TimelineClip): void {
    clipLookup.value.set(id, next);
    triggerRef(clipLookup);
  }

  function moveClip(id: string, start: number, trackId: string, mutating: boolean): void {
    if (disabled.value) return;
    const clip = clipLookup.value.get(id);
    if (!clip || clip.locked) return;
    isMutating.value = mutating;
    draggingClipId.value = mutating ? id : draggingClipId.value;
    const clamped = Math.max(0, start);
    setClip(id, { ...clip, start: clamped, trackId });
    dirtyClipIds.add(id);
  }

  function trimClip(id: string, start: number, dur: number, mutating: boolean): void {
    if (disabled.value) return;
    const clip = clipLookup.value.get(id);
    if (!clip || clip.locked || dur <= 0) return;
    isMutating.value = mutating;
    draggingClipId.value = mutating ? id : draggingClipId.value;
    setClip(id, { ...clip, start: Math.max(0, start), duration: dur });
    dirtyClipIds.add(id);
  }

  function commitMutation(): void {
    isMutating.value = false;
    draggingClipId.value = null;
    snapEngine.reset();
    if (dirtyClipIds.size === 0) return;
    const ids = [...dirtyClipIds];
    dirtyClipIds.clear();

    const before = new Map((clipsModel.value.value ?? []).map(c => [c.id, c]));
    const changes: TimelineClipChange[] = [];
    const patchById = new Map<string, TimelineClip>();
    for (const id of ids) {
      const clip = clipLookup.value.get(id);
      if (!clip) continue;
      patchById.set(id, clip);
      if (before.get(id)?.duration !== clip.duration)
        changes.push({ type: 'trim', id, start: clip.start, duration: clip.duration });
      else
        changes.push({ type: 'move', id, trackId: clip.trackId, start: clip.start });
    }
    clipsModel.set((clipsModel.value.value ?? []).map(c => patchById.get(c.id) ?? c));
    if (changes.length) options.onClipsChange?.(changes);
    options.onClipCommit?.(ids);
  }

  function commitSelection(next: Set<string>): void {
    selectedClipIds.value = next;
    const ids = [...next];
    selectedModel.set(ids);
    options.onSelectionChange?.(ids);
  }

  function addClip(clip: TimelineClip): void {
    if (disabled.value) return;
    clipLookup.value.set(clip.id, clip);
    triggerRef(clipLookup);
    clipsModel.set([...(clipsModel.value.value ?? []), clip]);
    options.onClipsChange?.([{ type: 'add', clip }]);
  }

  function updateClip(id: string, patch: Partial<TimelineClip>): void {
    if (disabled.value) return;
    const clip = clipLookup.value.get(id);
    if (!clip) return;
    const next = { ...clip, ...patch };
    setClip(id, next);
    clipsModel.set((clipsModel.value.value ?? []).map(c => (c.id === id ? next : c)));
    if (patch.start !== undefined || patch.duration !== undefined)
      options.onClipsChange?.([{ type: 'trim', id, start: next.start, duration: next.duration }]);
    else if (patch.trackId !== undefined)
      options.onClipsChange?.([{ type: 'move', id, trackId: next.trackId, start: next.start }]);
  }

  function removeClip(id: string): void {
    if (disabled.value) return;
    clipLookup.value.delete(id);
    triggerRef(clipLookup);
    clipsModel.set((clipsModel.value.value ?? []).filter(c => c.id !== id));
    if (selectedClipIds.value.has(id)) {
      const next = new Set(selectedClipIds.value);
      next.delete(id);
      commitSelection(next);
    }
    options.onClipsChange?.([{ type: 'remove', id }]);
  }

  function splitClip(id: string, at: number): void {
    if (disabled.value) return;
    const clip = clipLookup.value.get(id);
    if (!clip) return;
    const leftDur = at - clip.start;
    const rightDur = clip.start + clip.duration - at;
    if (leftDur <= 0 || rightDur <= 0) return;
    const left: TimelineClip = { ...clip, id: `${clip.id}-a`, duration: leftDur };
    const right: TimelineClip = { ...clip, id: `${clip.id}-b`, start: at, duration: rightDur };
    clipLookup.value.delete(id);
    clipLookup.value.set(left.id, left);
    clipLookup.value.set(right.id, right);
    triggerRef(clipLookup);
    clipsModel.set((clipsModel.value.value ?? []).flatMap(c => (c.id === id ? [left, right] : [c])));
    options.onClipsChange?.([{ type: 'split', id, at }]);
  }

  function nudgeSelected(deltaSeconds: number): void {
    if (disabled.value || selectedClipIds.value.size === 0) return;
    const ids = [...selectedClipIds.value];
    const changes: TimelineClipChange[] = [];
    const patchById = new Map<string, TimelineClip>();
    for (const id of ids) {
      const clip = clipLookup.value.get(id);
      if (!clip || clip.locked) continue;
      const start = Math.max(0, snapFrame(clip.start + deltaSeconds));
      const next = { ...clip, start };
      patchById.set(id, next);
      clipLookup.value.set(id, next);
      changes.push({ type: 'move', id, trackId: clip.trackId, start });
    }
    if (patchById.size === 0) return;
    triggerRef(clipLookup);
    clipsModel.set((clipsModel.value.value ?? []).map(c => patchById.get(c.id) ?? c));
    options.onClipsChange?.(changes);
    options.onClipCommit?.([...patchById.keys()]);
  }

  function moveSelectedToAdjacentTrack(dirSign: 1 | -1): void {
    if (disabled.value || selectedClipIds.value.size === 0) return;
    let focusedClipId: string | undefined;
    if (isClient) {
      const activeEl = getActiveElement();
      for (const [id, node] of clipEls) {
        if (node === activeEl) {
          focusedClipId = id;
          break;
        }
      }
    }
    const order = trackIds.value;
    const changes: TimelineClipChange[] = [];
    const patchById = new Map<string, TimelineClip>();
    for (const id of selectedClipIds.value) {
      const clip = clipLookup.value.get(id);
      if (!clip || clip.locked) continue;
      const idx = order.indexOf(clip.trackId);
      const nextIdx = idx + dirSign;
      if (nextIdx < 0 || nextIdx >= order.length) continue;
      const trackId = order[nextIdx]!;
      const next = { ...clip, trackId };
      patchById.set(id, next);
      clipLookup.value.set(id, next);
      changes.push({ type: 'move', id, trackId, start: clip.start });
    }
    if (patchById.size === 0) return;
    triggerRef(clipLookup);
    clipsModel.set((clipsModel.value.value ?? []).map(c => patchById.get(c.id) ?? c));
    options.onClipsChange?.(changes);
    options.onClipCommit?.([...patchById.keys()]);
    if (focusedClipId && patchById.has(focusedClipId)) {
      const targetId = focusedClipId;
      void nextTick(() => focusClip(targetId));
    }
  }

  function removeSelected(): void {
    if (disabled.value || selectedClipIds.value.size === 0) return;
    const ids = new Set(selectedClipIds.value);
    for (const id of ids) clipLookup.value.delete(id);
    triggerRef(clipLookup);
    const changes: TimelineClipChange[] = [...ids].map(id => ({ type: 'remove' as const, id }));
    clipsModel.set((clipsModel.value.value ?? []).filter(c => !ids.has(c.id)));
    commitSelection(new Set());
    options.onClipsChange?.(changes);
  }

  function setCurrentTime(seconds: number, scrubbing = false): void {
    if (disabled.value) return;
    const clamped = clamp(seconds, 0, duration.value || Number.MAX_SAFE_INTEGER);
    if (scrubbing) isMutating.value = true;
    if (clamped !== currentTime.value) currentTime.value = clamped;
  }

  function commitScrub(): void {
    isMutating.value = false;
    options.onScrubCommit?.(currentTime.value);
  }

  function setZoom(zoom: number): void {
    if (disabled.value) return;
    pxPerSecond.value = zoom;
  }

  function selectClip(id: string, additive = false): void {
    if (disabled.value) return;
    const next = additive ? new Set(selectedClipIds.value) : new Set<string>();
    if (additive && next.has(id)) next.delete(id);
    else next.add(id);
    commitSelection(next);
  }

  function setSelection(ids: string[]): void {
    if (disabled.value) return;
    commitSelection(new Set(ids));
  }

  function clearSelection(): void {
    if (disabled.value || selectedClipIds.value.size === 0) return;
    commitSelection(new Set());
  }

  const clipEls = new Map<string, HTMLElement>();
  const markerEls = new Map<string, HTMLElement>();

  function registerClipEl(id: string, el: HTMLElement | null): void {
    if (el) clipEls.set(id, el);
    else clipEls.delete(id);
  }
  function unregisterClipEl(id: string): void {
    clipEls.delete(id);
  }
  function registerMarkerEl(id: string, el: HTMLElement | null): void {
    if (el) markerEls.set(id, el);
    else markerEls.delete(id);
  }
  function unregisterMarkerEl(id: string): void {
    markerEls.delete(id);
  }

  function focusAdjacentClip(fromId: string, dirSign: 1 | -1): void {
    const order = orderedClipIds.value;
    const idx = order.indexOf(fromId);
    if (idx === -1) return;
    const nextIdx = idx + dirSign;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    clipEls.get(order[nextIdx]!)?.focus();
  }

  function focusClip(id: string): void {
    clipEls.get(id)?.focus();
  }

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    return {
      role: 'group' as const,
      'aria-roledescription': 'timeline',
      'aria-label': isLabelled ? undefined : 'Timeline',
      'aria-disabled': disabled.value || undefined,
      'data-timeline-root': '',
      'data-disabled': disabled.value ? '' : undefined,
      'data-orientation': 'horizontal',
      'data-mutating': isMutating.value ? '' : undefined,
      dir: direction.value,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'timeline',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        currentTime: round(currentTime.value, 3),
        offset: round(offset.value, 3),
        pxPerSecond: round(pxPerSecond.value, 2),
        duration: round(duration.value, 3),
        trackCount: trackIds.value.length,
        clipCount: orderedClipIds.value.length,
        selectedCount: selectedClipIds.value.size,
      }),
      actions: {
        setCurrentTime: (seconds: number) => {
          if (disabled.value) return false;
          setCurrentTime(Number(seconds), false);
          commitScrub();
          return true;
        },
        setZoom: (zoom: number) => {
          if (disabled.value) return false;
          setZoom(Number(zoom));
          return true;
        },
        selectClip: (id: string) => {
          if (disabled.value) return false;
          selectClip(String(id), false);
          return true;
        },
        clearSelection: () => {
          if (disabled.value) return false;
          clearSelection();
          return true;
        },
        splitClip: (id: string, at: number) => {
          if (disabled.value) return false;
          splitClip(String(id), Number(at));
          return true;
        },
        removeClip: (id: string) => {
          if (disabled.value) return false;
          removeClip(String(id));
          return true;
        },
      },
    });
  }

  const api: UseTimelineReturn = {
    timelineId,
    element: element.el,
    viewportEl,
    marquee,
    offset,
    pxPerSecond,
    currentTime,
    duration,
    fps,
    trackHeight,
    viewportWidth,
    snapping,
    disabled,
    direction,
    scale,
    invert,
    snapToFrame: snapFrame,
    formatTimecode,
    trackLookup,
    clipLookup,
    markerLookup,
    trackIds,
    orderedClipIds,
    orderedMarkerIds,
    tabStopClipId,
    selectedClipIds,
    snapEngine,
    snapTime,
    isMutating,
    draggingClipId,
    patchTrack,
    addClip,
    updateClip,
    removeClip,
    splitClip,
    moveClip,
    trimClip,
    commitMutation,
    nudgeSelected,
    moveSelectedToAdjacentTrack,
    removeSelected,
    setCurrentTime,
    commitScrub,
    setZoom,
    selectClip,
    setSelection,
    clearSelection,
    registerClipEl,
    unregisterClipEl,
    registerMarkerEl,
    unregisterMarkerEl,
    focusAdjacentClip,
    focusClip,
    parts: { root },
  };

  provideTimelineContext(api);
  return api;
}

export interface UseTimelineRulerOptions {
  timeline?: UseTimelineReturn;
  mode?: MaybeRefOrGetter<TimeRulerMode | undefined>;
  targetDensity?: MaybeRefOrGetter<number | undefined>;
}

export interface UseTimelineRulerReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  ticks: ComputedRef<Tick[]>;
  majorTicks: ComputedRef<Tick[]>;
  minorTicks: ComputedRef<Tick[]>;
  scale: (seconds: number) => number;
  formatTime: (seconds: number) => string;
  parts: {
    ruler: Part;
  };
}

/**
 * Time axis ruler synchronized to the timeline's `offset` / `pxPerSecond` / `fps`,
 * scrubbing the playhead on click or drag.
 */
export function useTimelineRuler(options: UseTimelineRulerOptions = {}): UseTimelineRulerReturn {
  const ctx = options.timeline ?? injectTimelineContext();

  const inner = useTimeRuler({
    offset: () => ctx.offset.value,
    onOffsetChange: (next) => { ctx.offset.value = next; },
    zoom: () => ctx.pxPerSecond.value,
    onZoomChange: (next) => { ctx.pxPerSecond.value = next; },
    duration: () => ctx.duration.value,
    fps: () => ctx.fps.value,
    mode: () => toValue(options.mode) ?? 'timecode',
    targetDensity: () => toValue(options.targetDensity) ?? 80,
    focusable: false,
    disabled: () => ctx.disabled.value,
    dir: () => ctx.direction.value,
    agent: false,
  });

  provideTimeRulerContext(inner);

  function timeFromClientX(clientX: number): number {
    const el = inner.element.value;
    if (!el) return ctx.currentTime.value;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return ctx.currentTime.value;
    const localX = ctx.direction.value === 'rtl' ? rect.right - clientX : clientX - rect.left;
    return ctx.invert(localX);
  }

  usePointerDrag(() => (ctx.disabled.value ? null : inner.element.value), {
    axis: 'x',
    threshold: 0,
    disabled: () => ctx.disabled.value,
    onStart: (state) => {
      ctx.setCurrentTime(ctx.snapToFrame(timeFromClientX(state.point.x)), true);
    },
    onMove: (state) => {
      ctx.setCurrentTime(ctx.snapToFrame(timeFromClientX(state.point.x)), true);
    },
    onEnd: () => {
      ctx.commitScrub();
    },
  });

  const scrubPart = definePart(() => ({
    'data-timeline-ruler': '',
    onPointerdown: (event: PointerEvent) => {
      if (ctx.disabled.value || event.button !== 0) return;
      ctx.setCurrentTime(ctx.snapToFrame(timeFromClientX(event.clientX)), true);
    },
  }));

  const ruler = computed(() => mergeParts(inner.parts.root.value, scrubPart.value));

  return {
    element: inner.element,
    ticks: inner.ticks,
    majorTicks: inner.majorTicks,
    minorTicks: inner.minorTicks,
    scale: inner.scale,
    formatTime: inner.formatTime,
    parts: { ruler },
  };
}

export interface UseTimelineTracksOptions {
  timeline?: UseTimelineReturn;
  marquee?: MaybeRefOrGetter<boolean | undefined>;
  requireShift?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseTimelineTracksReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  marquee: ShallowRef<TimelineMarqueeRect | null>;
  parts: {
    tracks: Part;
  };
}

/**
 * Scrollable lanes container + marquee selection surface.
 */
export function useTimelineTracks(options: UseTimelineTracksOptions = {}): UseTimelineTracksReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();

  const marqueeEnabled = computed(() => toValue(options.marquee) ?? true);
  const requireShift = computed(() => Boolean(toValue(options.requireShift)));

  watch(element.el, (node) => {
    ctx.viewportEl.value = node;
  }, { immediate: true });

  onScopeDispose(() => {
    if (ctx.viewportEl.value === element.el.value)
      ctx.viewportEl.value = null;
  });

  let pointerId = -1;
  let startClientX = 0;
  let startClientY = 0;
  let startTime = 0;

  function viewportRelative(clientX: number, clientY: number): { x: number; y: number } {
    const rect = element.el.value?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  function localXToTime(clientX: number): number {
    const rect = element.el.value?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    const localX = ctx.direction.value === 'rtl' ? rect.right - clientX : clientX - rect.left;
    return ctx.invert(localX);
  }

  useEventListener(element.el, 'pointerdown', (event: PointerEvent) => {
    if (ctx.disabled.value || !marqueeEnabled.value || event.button !== 0) return;
    if (requireShift.value && !event.shiftKey) return;
    if (event.target !== element.el.value) return;
    pointerId = event.pointerId;
    startClientX = event.clientX;
    startClientY = event.clientY;
    startTime = localXToTime(event.clientX);
    ctx.marquee.value = { ...viewportRelative(event.clientX, event.clientY), width: 0, height: 0 };
    capturePointer(element.el.value, event.pointerId);
  });

  useEventListener(element.el, 'pointermove', (event: PointerEvent) => {
    if (ctx.marquee.value === null || event.pointerId !== pointerId) return;
    const start = viewportRelative(startClientX, startClientY);
    const cur = viewportRelative(event.clientX, event.clientY);
    ctx.marquee.value = {
      x: Math.min(start.x, cur.x),
      y: Math.min(start.y, cur.y),
      width: Math.abs(cur.x - start.x),
      height: Math.abs(cur.y - start.y),
    };
  });

  function endMarquee(event: PointerEvent): void {
    if (ctx.marquee.value === null || event.pointerId !== pointerId) return;
    const endTime = localXToTime(event.clientX);
    const ids: string[] = [];
    for (const clip of ctx.clipLookup.value.values()) {
      if (clipIntersectsTime(clip, startTime, endTime)) ids.push(clip.id);
    }
    ctx.setSelection(ids);
    ctx.marquee.value = null;
    pointerId = -1;
    releasePointer(element.el.value, event.pointerId);
  }

  useEventListener(element.el, 'pointerup', endMarquee);
  useEventListener(element.el, 'pointercancel', endMarquee);

  const tracks = definePart(() => ({
    role: 'group' as const,
    'data-timeline-tracks': '',
    'data-orientation': 'horizontal',
    'data-disabled': ctx.disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    element: element.el,
    marquee: ctx.marquee,
    parts: { tracks },
  };
}

export interface UseTimelineTrackOptions {
  timeline?: UseTimelineReturn;
  trackId: MaybeRefOrGetter<string>;
}

export interface UseTimelineTrackReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  trackId: ComputedRef<string>;
  track: ComputedRef<TimelineTrack | undefined>;
  height: ComputedRef<number>;
  toggleFlag: (flag: 'muted' | 'locked' | 'soloed') => void;
  patchTrack: (patch: Partial<TimelineTrack>) => void;
  parts: {
    track: Part;
  };
}

/**
 * Single track lane resolving its track record and providing `TimelineTrackContext`.
 */
export function useTimelineTrack(options: UseTimelineTrackOptions): UseTimelineTrackReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();
  const trackId = computed(() => toValue(options.trackId));
  const track = computed(() => ctx.trackLookup.value.get(trackId.value));
  const height = computed(() => track.value?.height ?? ctx.trackHeight.value);

  function toggleFlag(flag: 'muted' | 'locked' | 'soloed'): void {
    const current = track.value;
    if (!current) return;
    ctx.patchTrack(trackId.value, { [flag]: !current[flag] });
  }

  function patchTrack(patch: Partial<TimelineTrack>): void {
    ctx.patchTrack(trackId.value, patch);
  }

  const trackPart = definePart(() => ({
    role: 'group' as const,
    'aria-label': track.value?.label ?? trackId.value,
    'data-timeline-track': '',
    'data-track-id': trackId.value,
    'data-muted': track.value?.muted ? '' : undefined,
    'data-locked': track.value?.locked ? '' : undefined,
    'data-soloed': track.value?.soloed ? '' : undefined,
    'data-hidden': track.value?.hidden ? '' : undefined,
    style: { height: `${height.value}px` },
  }), element.setRef);

  const api: UseTimelineTrackReturn = {
    element: element.el,
    trackId,
    track,
    height,
    toggleFlag,
    patchTrack,
    parts: { track: trackPart },
  };

  provideTimelineTrackContext(api);
  return api;
}

export interface UseTimelineTrackHeaderOptions {
  timeline?: UseTimelineReturn;
  track?: UseTimelineTrackReturn;
  minHeight?: MaybeRefOrGetter<number | undefined>;
  maxHeight?: MaybeRefOrGetter<number | undefined>;
}

export interface UseTimelineTrackHeaderReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  trackId: ComputedRef<string>;
  track: ComputedRef<TimelineTrack | undefined>;
  label: ComputedRef<string | undefined>;
  muted: ComputedRef<boolean>;
  locked: ComputedRef<boolean>;
  soloed: ComputedRef<boolean>;
  disabled: ComputedRef<boolean>;
  toggleMute: () => void;
  toggleLock: () => void;
  toggleSolo: () => void;
  setResizeRef: (node: unknown) => void;
  parts: {
    header: Part;
  };
}

/**
 * Track gutter header with mute / lock / solo toggles and height resize handle.
 */
export function useTimelineTrackHeader(options: UseTimelineTrackHeaderOptions = {}): UseTimelineTrackHeaderReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const trackCtx = options.track ?? injectTimelineTrackContext();
  const element = useElement<HTMLElement>();
  const resizeHandle = shallowRef<HTMLElement | null>(null);

  const minHeight = computed(() => toValue(options.minHeight) ?? 24);
  const maxHeight = computed(() => Math.max(minHeight.value, toValue(options.maxHeight) ?? 320));

  let startHeight = 0;
  usePointerDrag(() => (ctx.disabled.value ? null : resizeHandle.value), {
    axis: 'y',
    disabled: () => ctx.disabled.value,
    onStart: () => {
      startHeight = trackCtx.height.value;
    },
    onMove: (state) => {
      const next = clamp(startHeight + state.total.y, minHeight.value, maxHeight.value);
      trackCtx.patchTrack({ height: Math.round(next) });
    },
  });

  function setResizeRef(node: unknown): void {
    resizeHandle.value = node instanceof HTMLElement ? node : null;
  }

  const label = computed(() => trackCtx.track.value?.label);
  const muted = computed(() => Boolean(trackCtx.track.value?.muted));
  const locked = computed(() => Boolean(trackCtx.track.value?.locked));
  const soloed = computed(() => Boolean(trackCtx.track.value?.soloed));

  const header = definePart(() => ({
    'data-timeline-track-header': '',
    'data-track-id': trackCtx.trackId.value,
    'data-muted': muted.value ? '' : undefined,
    'data-locked': locked.value ? '' : undefined,
    'data-soloed': soloed.value ? '' : undefined,
  }), element.setRef);

  return {
    element: element.el,
    trackId: trackCtx.trackId,
    track: trackCtx.track,
    label,
    muted,
    locked,
    soloed,
    disabled: ctx.disabled,
    toggleMute: () => trackCtx.toggleFlag('muted'),
    toggleLock: () => trackCtx.toggleFlag('locked'),
    toggleSolo: () => trackCtx.toggleFlag('soloed'),
    setResizeRef,
    parts: { header },
  };
}

export interface UseTimelineClipOptions {
  timeline?: UseTimelineReturn;
  clipId: MaybeRefOrGetter<string>;
}

export interface UseTimelineClipReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  clipId: ComputedRef<string>;
  clip: ComputedRef<TimelineClip | undefined>;
  selected: ComputedRef<boolean>;
  dragging: ComputedRef<boolean>;
  locked: ComputedRef<boolean>;
  parts: {
    clip: Part;
  };
}

/**
 * Draggable, cross-track movable, roving-focusable clip block.
 */
export function useTimelineClip(options: UseTimelineClipOptions): UseTimelineClipReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();
  const clipId = computed(() => toValue(options.clipId));

  provideTimelineClipContext({ clipId });

  const clip = computed(() => ctx.clipLookup.value.get(clipId.value));
  const selected = computed(() => ctx.selectedClipIds.value.has(clipId.value));
  const dragging = computed(() => ctx.draggingClipId.value === clipId.value);
  const locked = computed(() => Boolean(clip.value?.locked));
  const isTabStop = computed(() => ctx.tabStopClipId.value === clipId.value);

  const left = computed(() => {
    const c = clip.value;
    if (!c) return 0;
    return Math.min(ctx.scale(c.start), ctx.scale(c.start + c.duration));
  });

  const width = computed(() => {
    const c = clip.value;
    if (!c) return 0;
    return Math.abs(ctx.scale(c.start + c.duration) - ctx.scale(c.start));
  });

  const ariaLabel = computed(() => {
    const c = clip.value;
    if (!c) return 'clip';
    const name = c.label ?? clipId.value;
    return `${name}, start ${ctx.formatTimecode(c.start)}, duration ${ctx.formatTimecode(c.duration)}`;
  });

  watch([element.el, clipId], ([node, id], [_prevNode, prevId]) => {
    if (prevId && prevId !== id) ctx.unregisterClipEl(prevId);
    ctx.registerClipEl(id, node);
  });

  onScopeDispose(() => {
    ctx.unregisterClipEl(clipId.value);
  });

  let startStart = 0;
  let startTrackId = '';

  function trackIdAtClientY(clientX: number, clientY: number): string | undefined {
    const target = document.elementFromPoint(clientX, clientY);
    const row = target?.closest('[data-track-id]') as HTMLElement | null;
    return row?.dataset['trackId'];
  }

  usePointerDrag(() => (ctx.disabled.value || locked.value ? null : element.el.value), {
    axis: 'both',
    disabled: () => ctx.disabled.value || locked.value,
    stopPropagation: true,
    onStart: () => {
      const c = clip.value;
      if (!c) return false;
      startStart = c.start;
      startTrackId = c.trackId;
      if (!selected.value) ctx.selectClip(clipId.value, false);
      return undefined;
    },
    onMove: (state) => {
      const c = clip.value;
      if (!c) return;
      const dirSign = ctx.direction.value === 'rtl' ? -1 : 1;
      const deltaSeconds = (state.total.x / ctx.pxPerSecond.value) * dirSign;
      const rawStart = Math.max(0, startStart + deltaSeconds);
      const snapped = ctx.snapTime(rawStart, new Set([clipId.value]));
      const trackId = trackIdAtClientY(state.point.x, state.point.y) ?? startTrackId;
      ctx.moveClip(clipId.value, snapped, trackId, true);
    },
    onEnd: () => {
      ctx.commitMutation();
    },
  });

  function ensureSelected(): void {
    if (!selected.value) ctx.selectClip(clipId.value, false);
  }

  function nudgeByKey(logicalSign: 1 | -1, large: boolean): void {
    if (ctx.disabled.value) return;
    const sign = ctx.direction.value === 'rtl' ? (-logicalSign as 1 | -1) : logicalSign;
    const step = large ? 1 : (ctx.fps.value > 0 ? 1 / ctx.fps.value : 1);
    ensureSelected();
    ctx.nudgeSelected(sign * step);
  }

  const { resolve: resolveClipKey } = useKeymap({
    ArrowRight: 'right',
    'Shift+ArrowRight': 'rightLarge',
    ArrowLeft: 'left',
    'Shift+ArrowLeft': 'leftLarge',
    ArrowUp: 'up',
    ArrowDown: 'down',
    Home: 'home',
    End: 'end',
    Delete: 'delete',
    Backspace: 'delete',
  } as const);

  function onClipKeydown(event: KeyboardEvent): void {
    if (ctx.disabled.value) return;
    const action = resolveClipKey(event);
    if (!action) return;
    event.preventDefault();
    switch (action) {
      case 'right':
        nudgeByKey(1, false);
        break;
      case 'rightLarge':
        nudgeByKey(1, true);
        break;
      case 'left':
        nudgeByKey(-1, false);
        break;
      case 'leftLarge':
        nudgeByKey(-1, true);
        break;
      case 'up':
        ensureSelected();
        ctx.moveSelectedToAdjacentTrack(-1);
        break;
      case 'down':
        ensureSelected();
        ctx.moveSelectedToAdjacentTrack(1);
        break;
      case 'home': {
        const first = ctx.orderedClipIds.value[0];
        if (first && first !== clipId.value) ctx.focusClip(first);
        break;
      }
      case 'end': {
        const order = ctx.orderedClipIds.value;
        const last = order[order.length - 1];
        if (last && last !== clipId.value) ctx.focusClip(last);
        break;
      }
      case 'delete':
        ensureSelected();
        ctx.removeSelected();
        break;
    }
  }

  const clipPart = definePart(() => ({
    role: 'group' as const,
    'aria-roledescription': 'clip',
    'aria-label': ariaLabel.value,
    'data-timeline-clip': '',
    'data-clip-id': clipId.value,
    'data-selected': selected.value ? '' : undefined,
    'data-dragging': dragging.value ? '' : undefined,
    'data-locked': locked.value ? '' : undefined,
    tabindex: ctx.disabled.value ? undefined : (isTabStop.value ? 0 : -1),
    style: {
      position: 'absolute',
      left: `${left.value}px`,
      width: `${width.value}px`,
    },
    onKeydown: onClipKeydown,
    onPointerdown: (event: PointerEvent) => {
      if (ctx.disabled.value || event.button !== 0) return;
      if (event.shiftKey || event.metaKey || event.ctrlKey) ctx.selectClip(clipId.value, true);
      else if (!selected.value) ctx.selectClip(clipId.value, false);
      element.el.value?.focus();
    },
  }), element.setRef);

  return {
    element: element.el,
    clipId,
    clip,
    selected,
    dragging,
    locked,
    parts: { clip: clipPart },
  };
}

export interface UseTimelineClipHandleOptions {
  timeline?: UseTimelineReturn;
  clipId?: MaybeRefOrGetter<string | undefined>;
  side: MaybeRefOrGetter<'start' | 'end'>;
}

export interface UseTimelineClipHandleReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  side: ComputedRef<'start' | 'end'>;
  locked: ComputedRef<boolean>;
  parts: {
    handle: Part;
  };
}

/**
 * Horizontal `role="slider"` trim handle on a clip's start or end edge.
 */
export function useTimelineClipHandle(options: UseTimelineClipHandleOptions): UseTimelineClipHandleReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const clipCtx = injectTimelineClipContext(null);
  const element = useElement<HTMLElement>();
  const side = computed(() => toValue(options.side));

  const resolvedClipId = computed<string | undefined>(() => {
    const explicit = toValue(options.clipId);
    if (explicit) return explicit;
    if (clipCtx) return clipCtx.clipId.value;
    return (element.el.value?.closest('[data-clip-id]') as HTMLElement | null)?.dataset['clipId'];
  });

  const clip = computed(() => {
    const id = resolvedClipId.value;
    return id ? ctx.clipLookup.value.get(id) : undefined;
  });

  const locked = computed(() => Boolean(clip.value?.locked));

  const valueNow = computed(() => {
    const c = clip.value;
    if (!c) return 0;
    return side.value === 'start' ? c.start : c.start + c.duration;
  });

  const valueMin = computed(() => (side.value === 'start' ? 0 : (clip.value?.start ?? 0)));
  const valueMax = computed(() => {
    const c = clip.value;
    if (!c) return ctx.duration.value || 1;
    return side.value === 'start' ? c.start + c.duration : (ctx.duration.value || Number.MAX_SAFE_INTEGER);
  });
  const valueText = computed(() => ctx.formatTimecode(valueNow.value));

  function applyTrim(edgeTime: number): void {
    const c = clip.value;
    if (!c) return;
    const exclude = new Set([c.id]);
    const snapped = ctx.snapTime(edgeTime, exclude);
    if (side.value === 'start') {
      const end = c.start + c.duration;
      const nextStart = clamp(snapped, 0, end - 1e-4);
      ctx.trimClip(c.id, nextStart, end - nextStart, true);
    }
    else {
      const nextEnd = Math.max(snapped, c.start + 1e-4);
      ctx.trimClip(c.id, c.start, nextEnd - c.start, true);
    }
  }

  let startEdge = 0;

  usePointerDrag(() => (ctx.disabled.value || locked.value ? null : element.el.value), {
    axis: 'x',
    disabled: () => ctx.disabled.value || locked.value,
    stopPropagation: true,
    onStart: () => {
      startEdge = valueNow.value;
      return undefined;
    },
    onMove: (state) => {
      const dirSign = ctx.direction.value === 'rtl' ? -1 : 1;
      const deltaSeconds = (state.total.x / ctx.pxPerSecond.value) * dirSign;
      applyTrim(startEdge + deltaSeconds);
    },
    onEnd: () => {
      ctx.commitMutation();
    },
  });

  function trimByKey(logicalSign: 1 | -1, large: boolean): void {
    if (ctx.disabled.value || locked.value) return;
    const sign = ctx.direction.value === 'rtl' ? (-logicalSign as 1 | -1) : logicalSign;
    const step = large ? 1 : (ctx.fps.value > 0 ? 1 / ctx.fps.value : 1);
    applyTrim(valueNow.value + sign * step);
    ctx.commitMutation();
  }

  const { resolve: resolveTrimKey } = useKeymap({
    ArrowRight: 'right',
    'Shift+ArrowRight': 'rightLarge',
    ArrowLeft: 'left',
    'Shift+ArrowLeft': 'leftLarge',
  } as const);

  function onHandleKeydown(event: KeyboardEvent): void {
    if (ctx.disabled.value || locked.value) return;
    const action = resolveTrimKey(event);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (action === 'right') trimByKey(1, false);
    else if (action === 'rightLarge') trimByKey(1, true);
    else if (action === 'left') trimByKey(-1, false);
    else trimByKey(-1, true);
  }

  const handle = definePart(() => ({
    role: 'slider' as const,
    'aria-orientation': 'horizontal' as const,
    'aria-label': side.value === 'start' ? 'Trim start' : 'Trim end',
    'aria-valuemin': valueMin.value,
    'aria-valuemax': valueMax.value,
    'aria-valuenow': valueNow.value,
    'aria-valuetext': valueText.value,
    'aria-disabled': ctx.disabled.value || locked.value || undefined,
    'data-timeline-clip-handle': '',
    'data-side': side.value,
    'data-locked': locked.value ? '' : undefined,
    tabindex: ctx.disabled.value || locked.value ? undefined : 0,
    onKeydown: onHandleKeydown,
  }), element.setRef);

  return {
    element: element.el,
    side,
    locked,
    parts: { handle },
  };
}

export interface UseTimelinePlayheadOptions {
  timeline?: UseTimelineReturn;
  label?: MaybeRefOrGetter<string | undefined>;
}

export interface UseTimelinePlayheadReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  currentTime: WritableComputedRef<number>;
  parts: {
    playhead: Part;
  };
}

/**
 * Playhead scrubber (`role="slider"` over `[0, duration]` with SMPTE timecode `aria-valuetext`).
 */
export function useTimelinePlayhead(options: UseTimelinePlayheadOptions = {}): UseTimelinePlayheadReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();

  const label = computed(() => toValue(options.label) ?? 'Playhead');
  const left = computed(() => ctx.scale(ctx.currentTime.value));
  const valueText = computed(() => ctx.formatTimecode(ctx.currentTime.value));
  const durationMax = computed(() => ctx.duration.value || Number.MAX_SAFE_INTEGER);

  let startTime = 0;

  usePointerDrag(() => (ctx.disabled.value ? null : element.el.value), {
    axis: 'x',
    disabled: () => ctx.disabled.value,
    stopPropagation: true,
    onStart: () => {
      startTime = ctx.currentTime.value;
      return undefined;
    },
    onMove: (state) => {
      const dirSign = ctx.direction.value === 'rtl' ? -1 : 1;
      const deltaSeconds = (state.total.x / ctx.pxPerSecond.value) * dirSign;
      ctx.setCurrentTime(ctx.snapToFrame(startTime + deltaSeconds), true);
    },
    onEnd: () => {
      ctx.commitScrub();
    },
  });

  function stepByKey(logicalSign: 1 | -1, large: boolean): void {
    if (ctx.disabled.value) return;
    const sign = ctx.direction.value === 'rtl' ? (-logicalSign as 1 | -1) : logicalSign;
    const frame = ctx.fps.value > 0 ? 1 / ctx.fps.value : 1;
    const delta = sign * (large ? 1 : frame);
    ctx.setCurrentTime(ctx.snapToFrame(ctx.currentTime.value + delta), false);
    ctx.commitScrub();
  }

  const { resolve: resolvePlayheadKey } = useKeymap({
    ArrowRight: 'right',
    'Shift+ArrowRight': 'rightLarge',
    ArrowLeft: 'left',
    'Shift+ArrowLeft': 'leftLarge',
    Home: 'home',
    End: 'end',
  } as const);

  function onPlayheadKeydown(event: KeyboardEvent): void {
    if (ctx.disabled.value) return;
    const action = resolvePlayheadKey(event);
    if (!action) return;
    event.preventDefault();
    switch (action) {
      case 'right':
        stepByKey(1, false);
        break;
      case 'rightLarge':
        stepByKey(1, true);
        break;
      case 'left':
        stepByKey(-1, false);
        break;
      case 'leftLarge':
        stepByKey(-1, true);
        break;
      case 'home':
        ctx.setCurrentTime(0, false);
        ctx.commitScrub();
        break;
      case 'end':
        ctx.setCurrentTime(ctx.duration.value, false);
        ctx.commitScrub();
        break;
    }
  }

  const playhead = definePart(() => ({
    role: 'slider' as const,
    'aria-orientation': 'horizontal' as const,
    'aria-label': label.value,
    'aria-valuemin': 0,
    'aria-valuemax': durationMax.value,
    'aria-valuenow': ctx.currentTime.value,
    'aria-valuetext': valueText.value,
    'aria-disabled': ctx.disabled.value || undefined,
    'data-timeline-playhead': '',
    'data-disabled': ctx.disabled.value ? '' : undefined,
    tabindex: ctx.disabled.value ? undefined : 0,
    style: {
      position: 'absolute',
      left: `${left.value}px`,
      top: '0',
    },
    onKeydown: onPlayheadKeydown,
  }), element.setRef);

  return {
    element: element.el,
    currentTime: ctx.currentTime,
    parts: { playhead },
  };
}

export interface UseTimelineMarkerOptions {
  timeline?: UseTimelineReturn;
  markerId: MaybeRefOrGetter<string>;
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseTimelineMarkerReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  marker: ComputedRef<TimelineMarker | undefined>;
  parts: {
    marker: Part;
  };
}

/**
 * Time-pinned marker button (`data-marker-id`) that jumps the playhead on click.
 */
export function useTimelineMarker(options: UseTimelineMarkerOptions): UseTimelineMarkerReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();
  const markerId = computed(() => toValue(options.markerId));
  const nativeButton = computed(() => toValue(options.nativeButton) ?? true);

  const marker = computed(() => ctx.markerLookup.value.get(markerId.value));
  const left = computed(() => ctx.scale(marker.value?.time ?? 0));
  const isTabStop = computed(() => ctx.orderedMarkerIds.value[0] === markerId.value);

  const ariaLabel = computed(() => {
    const m = marker.value;
    if (!m) return 'marker';
    return `${m.label ?? 'Marker'}, ${ctx.formatTimecode(m.time)}`;
  });

  watch([element.el, markerId], ([node, id], [_prevNode, prevId]) => {
    if (prevId && prevId !== id) ctx.unregisterMarkerEl(prevId);
    ctx.registerMarkerEl(id, node);
  });

  onScopeDispose(() => {
    ctx.unregisterMarkerEl(markerId.value);
  });

  const markerPart = definePart(() => ({
    role: nativeButton.value ? undefined : ('button' as const),
    type: nativeButton.value ? ('button' as const) : undefined,
    'aria-label': ariaLabel.value,
    disabled: nativeButton.value ? (ctx.disabled.value || undefined) : undefined,
    'aria-disabled': nativeButton.value ? undefined : (ctx.disabled.value || undefined),
    'data-timeline-marker': '',
    'data-marker-id': markerId.value,
    tabindex: ctx.disabled.value ? undefined : (isTabStop.value ? 0 : -1),
    style: {
      position: 'absolute',
      left: `${left.value}px`,
      top: '0',
    },
    onClick: () => {
      const m = marker.value;
      if (!m || ctx.disabled.value) return;
      ctx.setCurrentTime(m.time, false);
      ctx.commitScrub();
    },
  }), element.setRef);

  return {
    element: element.el,
    marker,
    parts: { marker: markerPart },
  };
}

export interface UseTimelineSelectionOptions {
  timeline?: UseTimelineReturn;
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseTimelineSelectionReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  active: ComputedRef<boolean>;
  rect: ComputedRef<TimelineMarqueeRect>;
  parts: {
    selection: Part;
  };
}

const ZERO_RECT: TimelineMarqueeRect = { x: 0, y: 0, width: 0, height: 0 };

/**
 * Marquee selection rectangle overlay inside `TimelineTracks`.
 */
export function useTimelineSelection(options: UseTimelineSelectionOptions = {}): UseTimelineSelectionReturn {
  const ctx = options.timeline ?? injectTimelineContext();
  const element = useElement<HTMLElement>();
  const forceMount = computed(() => Boolean(toValue(options.forceMount)));

  const active = computed(() => forceMount.value || ctx.marquee.value !== null);
  const rect = computed(() => ctx.marquee.value ?? ZERO_RECT);

  const selection = definePart(() => ({
    'data-timeline-selection': '',
    'aria-hidden': 'true' as const,
    style: {
      position: 'absolute',
      left: `${rect.value.x}px`,
      top: `${rect.value.y}px`,
      width: `${rect.value.width}px`,
      height: `${rect.value.height}px`,
      pointerEvents: 'none',
    },
  }), element.setRef);

  return {
    element: element.el,
    active,
    rect,
    parts: { selection },
  };
}

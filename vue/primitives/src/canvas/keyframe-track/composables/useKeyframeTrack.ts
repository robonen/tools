import type { ComputedRef, MaybeRefOrGetter, Ref, ShallowRef, WritableComputedRef } from 'vue';
import type { Part } from '../../../core/parts';
import type { SnapTarget, UseSnappingReturn } from '../../../internal/snapping';
import type { CurveEditorAnchor } from '../../curve-editor';
import type { KeyframeTrackDirection, KeyframeTrackKeyframeData } from './utils';
import { clamp, round } from '@robonen/stdlib';
import { useControllable, useElementSize, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, mergeParts, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { formatClock, framesToTimecode, secondsToFrames, useScale } from '../../../internal/scale';
import { gridTargets, useSnapping } from '../../../internal/snapping';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useId } from '../../../utilities/config-provider/useId';
import { provideCurveEditorContext, useCurveEditor } from '../../curve-editor';
import { injectTimelineContext } from '../../timeline';
import { injectKeyframeTrackContext, provideKeyframeTrackContext } from './context';
import {
  DEFAULT_KEYFRAME_EASING,
  clampKeyframeTime,
  defaultKeyframeValueText,
  sampleKeyframes,
  sortKeyframes,
} from './utils';

const DEFAULT_VALUE_RANGE: readonly [number, number] = Object.freeze([0, 1]);

export interface UseKeyframeTrackOptions {
  modelValue?: MaybeRefOrGetter<KeyframeTrackKeyframeData[] | undefined>;
  defaultValue?: MaybeRefOrGetter<KeyframeTrackKeyframeData[] | undefined>;
  onUpdateModelValue?: (keyframes: KeyframeTrackKeyframeData[]) => void;

  selectedId?: MaybeRefOrGetter<string | null | undefined>;
  defaultSelectedId?: MaybeRefOrGetter<string | null | undefined>;
  onUpdateSelectedId?: (selectedId: string | null) => void;

  property?: MaybeRefOrGetter<string | undefined>;
  valueAxis?: MaybeRefOrGetter<boolean | undefined>;
  valueRange?: MaybeRefOrGetter<readonly [number, number] | undefined>;
  duration?: MaybeRefOrGetter<number | undefined>;
  fps?: MaybeRefOrGetter<number | undefined>;
  step?: MaybeRefOrGetter<number | undefined>;
  largeStep?: MaybeRefOrGetter<number | undefined>;
  valueStep?: MaybeRefOrGetter<number | undefined>;
  snapStep?: MaybeRefOrGetter<number | undefined>;
  snapping?: MaybeRefOrGetter<boolean | undefined>;
  allowOverlap?: MaybeRefOrGetter<boolean | undefined>;
  minTimeBetween?: MaybeRefOrGetter<number | undefined>;
  snapThresholdPx?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  dir?: MaybeRefOrGetter<KeyframeTrackDirection | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  agent?: boolean;

  onKeyframeCommit?: (id: string) => void;
}

export interface UseKeyframeTrackReturn {
  trackId: string;
  element: Readonly<ShallowRef<HTMLElement | null>>;
  keyframes: ComputedRef<KeyframeTrackKeyframeData[]>;
  indexById: ComputedRef<Map<string, number>>;
  selectedId: WritableComputedRef<string | null>;
  property: ComputedRef<string | undefined>;
  valueAxis: ComputedRef<boolean>;
  valueRange: ComputedRef<readonly [number, number]>;
  duration: ComputedRef<number>;
  fps: ComputedRef<number>;
  step: ComputedRef<number>;
  largeStep: ComputedRef<number>;
  valueStep: ComputedRef<number>;
  allowOverlap: ComputedRef<boolean>;
  minTimeBetween: ComputedRef<number>;
  snapping: ComputedRef<boolean>;
  disabled: ComputedRef<boolean>;
  direction: ComputedRef<KeyframeTrackDirection>;
  laneWidth: ComputedRef<number>;
  laneHeight: ComputedRef<number>;

  projection: (seconds: number) => number;
  invert: (px: number) => number;
  projectValue: (value: number) => number;
  invertValue: (px: number) => number;
  formatTime: (seconds: number) => string;
  snapTime: (seconds: number, exclude?: string) => number;
  snapEngine: UseSnappingReturn;

  isMutating: Readonly<Ref<boolean>>;
  draggingId: Readonly<Ref<string | null>>;
  inTimeline: boolean;

  sampleAt: (time: number) => number;
  getValueCurve: (samples?: number) => Array<{ time: number; value: number }>;

  select: (id: string | null) => void;
  addKeyframe: (time: number, value?: number) => string | undefined;
  removeKeyframe: (id: string) => void;
  moveKeyframe: (id: string, time: number, value?: number, mutating?: boolean) => void;
  setEasing: (id: string, bezier: [number, number, number, number]) => void;
  commit: () => void;

  registerKeyframeEl: (id: string, el: HTMLElement | null) => void;
  focusAdjacent: (fromId: string, direction: 1 | -1) => void;
  focusKeyframe: (id: string) => void;

  parts: {
    root: Part;
  };
}

/**
 * Headless animation keyframe track with cubic-bezier segment easing, frame-grid
 * snapping, time/value projection, and optional `Timeline` lane inheritance.
 */
export function useKeyframeTrack(options: UseKeyframeTrackOptions = {}): UseKeyframeTrackReturn {
  const trackId = useId(undefined, 'keyframe-track').value;
  const localDirection = useDirection(() => toValue(options.dir));
  const element = useElement<HTMLElement>();

  const timeline = injectTimelineContext(null);
  const inTimeline = timeline !== null;

  const property = computed(() => toValue(options.property));
  const valueAxis = computed(() => Boolean(toValue(options.valueAxis)));
  const valueRange = computed<readonly [number, number]>(() => toValue(options.valueRange) ?? DEFAULT_VALUE_RANGE);
  const fpsProp = computed(() => toValue(options.fps) ?? 30);
  const valueStep = computed(() => toValue(options.valueStep) ?? 0.01);
  const snapping = computed(() => toValue(options.snapping) ?? true);
  const allowOverlap = computed(() => Boolean(toValue(options.allowOverlap)));
  const snapThresholdPx = computed(() => toValue(options.snapThresholdPx) ?? 8);
  const disabled = computed(() => Boolean(toValue(options.disabled)));

  const model = useControllable<KeyframeTrackKeyframeData[]>({
    value: () => toValue(options.modelValue),
    defaultValue: sortKeyframes(toValue(options.defaultValue) ?? []),
    onChange: next => options.onUpdateModelValue?.(next),
  });

  const selectedModel = useControllable<string | null>({
    value: () => toValue(options.selectedId),
    defaultValue: toValue(options.defaultSelectedId) ?? null,
    onChange: next => options.onUpdateSelectedId?.(next),
  });

  const selectedId = computed<string | null>({
    get: () => selectedModel.value.value,
    set: (next) => { selectedModel.set(next); },
  });

  const isMutating = shallowRef(false);
  const draggingId = shallowRef<string | null>(null);
  const working = shallowRef<KeyframeTrackKeyframeData[]>(sortKeyframes(model.value.value ?? []));

  function reconcile(): void {
    if (isMutating.value) return;
    working.value = sortKeyframes(model.value.value ?? []);
  }

  watch(model.value, reconcile, { immediate: true, deep: 1 });

  const keyframes = computed(() => working.value);

  const indexById = computed(() => {
    const m = new Map<string, number>();
    const list = working.value;
    for (let i = 0; i < list.length; i++) m.set(list[i]!.id, i);
    return m;
  });

  const direction = computed<KeyframeTrackDirection>(() =>
    inTimeline ? timeline.direction.value : localDirection.value);
  const fps = computed(() => (inTimeline ? timeline.fps.value : fpsProp.value));
  const frameStep = computed(() => (fps.value > 0 ? 1 / fps.value : 1));
  const step = computed(() => {
    const explicit = toValue(options.step);
    return explicit !== undefined && explicit > 0 ? explicit : frameStep.value;
  });
  const largeStep = computed(() => {
    const explicit = toValue(options.largeStep);
    return explicit !== undefined && explicit > 0 ? explicit : frameStep.value * 10;
  });
  const snapStep = computed(() => {
    const explicit = toValue(options.snapStep);
    return explicit !== undefined && explicit > 0 ? explicit : frameStep.value;
  });
  const minTimeBetween = computed(() => {
    const explicit = toValue(options.minTimeBetween);
    return explicit !== undefined ? explicit : frameStep.value;
  });

  const duration = computed(() => {
    const explicit = toValue(options.duration);
    if (explicit !== undefined && explicit > 0) return explicit;
    if (inTimeline) return timeline.duration.value;
    let max = 0;
    for (const k of working.value) {
      if (k.time > max) max = k.time;
    }
    return max > 0 ? max : 1;
  });

  const { width: measuredWidth, height: measuredHeight } = useElementSize(element.el);

  const laneWidth = computed(() => (inTimeline ? timeline.viewportWidth.value : measuredWidth.value));
  const laneHeight = computed(() => measuredHeight.value);

  const isRtl = computed(() => direction.value === 'rtl');

  const localScale = useScale({
    domain: () => [0, duration.value] as const,
    range: () => [0, measuredWidth.value] as const,
    rtl: () => isRtl.value,
    tickKind: 'none',
  });

  function projection(seconds: number): number {
    if (inTimeline) return timeline.scale(seconds);
    if (measuredWidth.value <= 0) return 0;
    return localScale.scale(seconds);
  }

  function invert(px: number): number {
    if (inTimeline) return timeline.invert(px);
    if (measuredWidth.value <= 0) return 0;
    return localScale.invert(px);
  }

  const valueScale = useScale({
    domain: () => valueRange.value,
    range: () => [0, laneHeight.value] as const,
    orientation: 'vertical',
    clamp: true,
  });

  function projectValue(value: number): number {
    if (laneHeight.value <= 0) return 0;
    return valueScale.scale(value);
  }

  function invertValue(px: number): number {
    if (laneHeight.value <= 0) return valueRange.value[0];
    return valueScale.invert(px);
  }

  function formatTime(seconds: number): string {
    if (inTimeline) return timeline.formatTimecode(seconds);
    if (fps.value > 0) return framesToTimecode(secondsToFrames(seconds, fps.value), fps.value);
    return formatClock(seconds);
  }

  const snapTargets = computed<SnapTarget[]>(() => {
    if (!snapping.value || laneWidth.value <= 0) return [];
    const lo = inTimeline ? timeline.invert(0) : 0;
    const hi = inTimeline ? timeline.invert(laneWidth.value) : duration.value;
    return gridTargets(Math.min(lo, hi), Math.max(lo, hi), snapStep.value, projection, 'x');
  });

  const snapEngine = useSnapping({
    enabled: () => snapping.value && !disabled.value && laneWidth.value > 0,
    thresholdPx: () => snapThresholdPx.value,
    axis: '1d',
    project: (value: number) => projection(value),
    targets: () => snapTargets.value,
  });

  function snapTime(seconds: number, exclude?: string): number {
    if (!snapping.value || disabled.value || laneWidth.value <= 0) return seconds;
    return snapEngine.snap1d(seconds, exclude !== undefined ? { exclude } : undefined).value;
  }

  function sampleAt(time: number): number {
    return sampleKeyframes(working.value, time, valueRange.value);
  }

  function getValueCurve(samples = 64): Array<{ time: number; value: number }> {
    const out: Array<{ time: number; value: number }> = [];
    const total = duration.value;
    if (samples < 2 || total <= 0) return out;
    for (let i = 0; i < samples; i++) {
      const time = (i / (samples - 1)) * total;
      out.push({ time, value: sampleAt(time) });
    }
    return out;
  }

  function select(id: string | null): void {
    if (disabled.value) return;
    if (selectedId.value === id) return;
    selectedId.value = id;
  }

  const dirtyIds = new Set<string>();
  let idCounter = working.value.length;

  function setKeyframes(next: KeyframeTrackKeyframeData[], dirtyId?: string): void {
    working.value = sortKeyframes(next);
    if (dirtyId !== undefined) dirtyIds.add(dirtyId);
    triggerRef(working);
  }

  function indexOf(id: string): number {
    return indexById.value.get(id) ?? -1;
  }

  function addKeyframe(time: number, value?: number): string | undefined {
    if (disabled.value) return undefined;
    const t = clamp(time, 0, duration.value || Number.MAX_SAFE_INTEGER);
    const v = value ?? sampleAt(t);
    const id = `${trackId}-kf-${idCounter++}`;
    const next: KeyframeTrackKeyframeData = { id, time: t, value: v };
    const candidate = sortKeyframes([...working.value, next]);
    working.value = candidate;
    model.set(candidate.map(k => ({ ...k })));
    options.onKeyframeCommit?.(id);
    return id;
  }

  function removeKeyframe(id: string): void {
    if (disabled.value) return;
    const candidate = working.value.filter(k => k.id !== id);
    if (candidate.length === working.value.length) return;
    working.value = candidate;
    model.set(candidate.map(k => ({ ...k })));
    if (selectedId.value === id) selectedId.value = null;
    options.onKeyframeCommit?.(id);
  }

  function moveKeyframe(id: string, time: number, value?: number, mutating = false): void {
    if (disabled.value) return;
    const index = indexOf(id);
    if (index === -1) return;
    const current = working.value[index]!;
    isMutating.value = mutating;
    draggingId.value = mutating ? id : draggingId.value;

    const t = clampKeyframeTime(working.value, index, time, {
      allowOverlap: allowOverlap.value,
      minTimeBetween: minTimeBetween.value,
      duration: duration.value,
    });
    let v = current.value;
    if (value !== undefined) {
      const lo = Math.min(valueRange.value[0], valueRange.value[1]);
      const hi = Math.max(valueRange.value[0], valueRange.value[1]);
      v = clamp(value, lo, hi);
    }

    if (t === current.time && v === current.value) return;

    const candidate = working.value.slice();
    candidate[index] = { ...current, time: t, value: v };
    setKeyframes(candidate, id);

    if (!mutating) commit();
  }

  function setEasing(id: string, bezier: [number, number, number, number]): void {
    if (disabled.value) return;
    const index = indexOf(id);
    if (index === -1) return;
    const current = working.value[index]!;
    const candidate = working.value.slice();
    candidate[index] = { ...current, easing: bezier };
    working.value = candidate;
    triggerRef(working);
    model.set(candidate.map(k => ({ ...k })));
    options.onKeyframeCommit?.(id);
  }

  function commit(): void {
    const wasMutating = isMutating.value;
    isMutating.value = false;
    draggingId.value = null;
    if (dirtyIds.size === 0 && !wasMutating) return;
    const ids = [...dirtyIds];
    dirtyIds.clear();
    if (ids.length === 0) return;
    model.set(working.value.map(k => ({ ...k })));
    for (const id of ids) options.onKeyframeCommit?.(id);
  }

  const keyframeEls = new Map<string, HTMLElement>();
  function registerKeyframeEl(id: string, el: HTMLElement | null): void {
    if (el) keyframeEls.set(id, el);
    else keyframeEls.delete(id);
  }

  function focusKeyframe(id: string): void {
    keyframeEls.get(id)?.focus();
  }

  function focusAdjacent(fromId: string, dirSign: 1 | -1): void {
    const order = working.value;
    const idx = indexOf(fromId);
    if (idx === -1) return;
    const nextIdx = idx + dirSign;
    if (nextIdx < 0 || nextIdx >= order.length) return;
    focusKeyframe(order[nextIdx]!.id);
  }

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const defaultLabel = property.value ? `${property.value} keyframes` : 'Keyframes';
    return {
      role: 'group' as const,
      'aria-roledescription': 'keyframe track',
      'aria-label': isLabelled ? undefined : defaultLabel,
      'aria-disabled': disabled.value || undefined,
      'data-keyframe-track-root': '',
      'data-disabled': disabled.value ? '' : undefined,
      'data-value-axis': valueAxis.value ? '' : undefined,
      'data-in-timeline': inTimeline ? '' : undefined,
      'data-mutating': isMutating.value ? '' : undefined,
      'data-orientation': 'horizontal',
      dir: direction.value,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'keyframe-track',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        property: property.value ?? null,
        selectedId: selectedId.value,
        keyframeCount: keyframes.value.length,
        duration: Math.round(duration.value * 1000) / 1000,
        valueAxis: valueAxis.value,
      }),
      actions: {
        addKeyframe: (time: number, value?: number) => {
          if (disabled.value) return false;
          return addKeyframe(Number(time), value === undefined ? undefined : Number(value)) !== undefined;
        },
        removeKeyframe: (id: string) => {
          if (disabled.value) return false;
          removeKeyframe(String(id));
          return true;
        },
        moveKeyframe: (id: string, time: number, value?: number) => {
          if (disabled.value) return false;
          moveKeyframe(String(id), Number(time), value === undefined ? undefined : Number(value), false);
          return true;
        },
        setEasing: (id: string, x1: number, y1: number, x2: number, y2: number) => {
          if (disabled.value) return false;
          setEasing(String(id), [Number(x1), Number(y1), Number(x2), Number(y2)]);
          return true;
        },
        select: (id: string | null) => {
          if (disabled.value) return false;
          select(id === null ? null : String(id));
          return true;
        },
      },
    });
  }

  const api: UseKeyframeTrackReturn = {
    trackId,
    element: element.el,
    keyframes,
    indexById,
    selectedId,
    property,
    valueAxis,
    valueRange,
    duration,
    fps,
    step,
    largeStep,
    valueStep,
    allowOverlap,
    minTimeBetween,
    snapping,
    disabled,
    direction,
    laneWidth,
    laneHeight,
    projection,
    invert,
    projectValue,
    invertValue,
    formatTime,
    snapTime,
    snapEngine,
    isMutating,
    draggingId,
    inTimeline,
    sampleAt,
    getValueCurve,
    select,
    addKeyframe,
    removeKeyframe,
    moveKeyframe,
    setEasing,
    commit,
    registerKeyframeEl,
    focusAdjacent,
    focusKeyframe,
    parts: { root },
  };

  provideKeyframeTrackContext(api);
  return api;
}

export interface UseKeyframeTrackKeyframeOptions {
  track?: UseKeyframeTrackReturn;
  keyframeId: MaybeRefOrGetter<string>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
}

export interface UseKeyframeTrackKeyframeReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  visible: ComputedRef<boolean>;
  keyframe: ComputedRef<KeyframeTrackKeyframeData | undefined>;
  selected: ComputedRef<boolean>;
  dragging: ComputedRef<boolean>;
  x: ComputedRef<number>;
  y: ComputedRef<number>;
  parts: {
    keyframe: Part;
  };
}

/**
 * Draggable, roving-focusable `role="slider"` keyframe diamond on the track.
 */
export function useKeyframeTrackKeyframe(options: UseKeyframeTrackKeyframeOptions): UseKeyframeTrackKeyframeReturn {
  const ctx = options.track ?? injectKeyframeTrackContext();
  const element = useElement<HTMLElement>();
  const keyframeId = computed(() => toValue(options.keyframeId));

  const index = computed(() => ctx.indexById.value.get(keyframeId.value) ?? -1);
  const keyframe = computed(() => ctx.keyframes.value[index.value]);
  const visible = computed(() => keyframe.value !== undefined);

  const isSelected = computed(() => ctx.selectedId.value === keyframeId.value);
  const isDragging = computed(() => ctx.draggingId.value === keyframeId.value);

  const isTabStop = computed(() => {
    if (ctx.disabled.value) return false;
    if (ctx.selectedId.value === null) return index.value === 0;
    return isSelected.value;
  });

  const tabindex = computed(() => (ctx.disabled.value ? -1 : (isTabStop.value ? 0 : -1)));

  const pxX = computed(() => (keyframe.value ? ctx.projection(keyframe.value.time) : 0));
  const pxY = computed(() => (keyframe.value ? ctx.projectValue(keyframe.value.value) : 0));

  const ariaValueMin = computed(() => {
    if (ctx.valueAxis.value) return Math.min(ctx.valueRange.value[0], ctx.valueRange.value[1]);
    return 0;
  });
  const ariaValueMax = computed(() => {
    if (ctx.valueAxis.value) return Math.max(ctx.valueRange.value[0], ctx.valueRange.value[1]);
    return ctx.duration.value;
  });
  const ariaValueNow = computed(() => {
    if (!keyframe.value) return 0;
    return ctx.valueAxis.value ? keyframe.value.value : keyframe.value.time;
  });
  const ariaValueText = computed(() => {
    if (!keyframe.value) return undefined;
    const time = ctx.formatTime(keyframe.value.time);
    const valueText = defaultKeyframeValueText(keyframe.value.value, ctx.property.value);
    return `${time}, ${valueText}`;
  });
  const defaultLabel = computed(() => {
    const n = Math.max(1, index.value + 1);
    return ctx.property.value ? `${ctx.property.value} keyframe ${n}` : `Keyframe ${n}`;
  });

  watch([element.el, keyframeId], ([node, id], [_prevNode, prevId]) => {
    if (prevId && prevId !== id) ctx.registerKeyframeEl(prevId, null);
    ctx.registerKeyframeEl(id, node);
  });

  onScopeDispose(() => {
    ctx.registerKeyframeEl(keyframeId.value, null);
  });

  let dragOriginX = 0;
  let dragOriginY = 0;
  usePointerDrag(element.el, {
    axis: 'both',
    threshold: 0,
    disabled: () => ctx.disabled.value,
    onStart: () => {
      ctx.select(keyframeId.value);
      dragOriginX = pxX.value;
      dragOriginY = pxY.value;
    },
    onMove: (state) => {
      if (!keyframe.value) return;
      const rawTime = ctx.invert(dragOriginX + state.total.x);
      const time = ctx.snapTime(rawTime, keyframeId.value);
      const value = ctx.valueAxis.value ? ctx.invertValue(dragOriginY + state.total.y) : undefined;
      ctx.moveKeyframe(keyframeId.value, time, value, true);
    },
    onEnd: () => {
      ctx.commit();
    },
  });

  function nudgeTime(logicalSign: 1 | -1, large: boolean): void {
    if (ctx.disabled.value || !keyframe.value) return;
    const sign = ctx.direction.value === 'rtl' ? (-logicalSign as 1 | -1) : logicalSign;
    const unit = large ? ctx.largeStep.value : ctx.step.value;
    ctx.moveKeyframe(keyframeId.value, keyframe.value.time + sign * unit, undefined, false);
  }

  function nudgeValue(deltaValue: number): void {
    if (ctx.disabled.value || !keyframe.value) return;
    ctx.moveKeyframe(keyframeId.value, keyframe.value.time, keyframe.value.value + deltaValue, false);
  }

  const { resolve: resolveKeyframeKey } = useKeymap({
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

  function onKeyframeKeydown(event: KeyboardEvent): void {
    if (ctx.disabled.value || !keyframe.value) return;
    const action = resolveKeyframeKey(event);
    if (!action) return;
    event.preventDefault();
    switch (action) {
      case 'right':
        nudgeTime(1, false);
        break;
      case 'rightLarge':
        nudgeTime(1, true);
        break;
      case 'left':
        nudgeTime(-1, false);
        break;
      case 'leftLarge':
        nudgeTime(-1, true);
        break;
      case 'up':
        if (ctx.valueAxis.value) nudgeValue(ctx.valueStep.value);
        else ctx.focusAdjacent(keyframeId.value, 1);
        break;
      case 'down':
        if (ctx.valueAxis.value) nudgeValue(-ctx.valueStep.value);
        else ctx.focusAdjacent(keyframeId.value, -1);
        break;
      case 'home':
        ctx.moveKeyframe(keyframeId.value, -Number.MAX_SAFE_INTEGER, undefined, false);
        break;
      case 'end':
        ctx.moveKeyframe(keyframeId.value, Number.MAX_SAFE_INTEGER, undefined, false);
        break;
      case 'delete':
        ctx.removeKeyframe(keyframeId.value);
        break;
    }
  }

  const keyframePart = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const style: Record<string, string | undefined> = {
      left: `${pxX.value}px`,
    };
    if (ctx.valueAxis.value)
      style['top'] = `${pxY.value}px`;

    return {
      role: 'slider' as const,
      tabindex: tabindex.value,
      'aria-label': isLabelled ? undefined : defaultLabel.value,
      'aria-valuemin': ariaValueMin.value,
      'aria-valuemax': ariaValueMax.value,
      'aria-valuenow': ariaValueNow.value,
      'aria-valuetext': ariaValueText.value,
      'aria-orientation': ctx.valueAxis.value ? ('vertical' as const) : ('horizontal' as const),
      'aria-disabled': ctx.disabled.value || undefined,
      'data-keyframe-track-keyframe': '',
      'data-keyframe-id': keyframeId.value,
      'data-selected': isSelected.value ? '' : undefined,
      'data-dragging': isDragging.value ? '' : undefined,
      'data-disabled': ctx.disabled.value ? '' : undefined,
      style,
      onKeydown: onKeyframeKeydown,
      onPointerdown: () => {
        if (!ctx.disabled.value) ctx.select(keyframeId.value);
      },
      onFocus: () => {
        if (!ctx.disabled.value) ctx.select(keyframeId.value);
      },
    };
  }, element.setRef);

  return {
    element: element.el,
    visible,
    keyframe,
    selected: isSelected,
    dragging: isDragging,
    x: pxX,
    y: pxY,
    parts: { keyframe: keyframePart },
  };
}

export interface UseKeyframeTrackSegmentOptions {
  track?: UseKeyframeTrackReturn;
  keyframeId: MaybeRefOrGetter<string>;
  samples?: MaybeRefOrGetter<number | undefined>;
}

export interface UseKeyframeTrackSegmentReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  visible: ComputedRef<boolean>;
  start: ComputedRef<KeyframeTrackKeyframeData | undefined>;
  end: ComputedRef<KeyframeTrackKeyframeData | undefined>;
  selected: ComputedRef<boolean>;
  width: ComputedRef<number>;
  path: ComputedRef<string>;
  parts: {
    segment: Part;
  };
}

function normalizeValue(value: number, a: number, b: number): number {
  if (a === b) return 0.5;
  const t = (value - a) / (b - a);
  return Math.min(Math.max(t, 0), 1);
}

/**
 * Decorative selectable interval between two adjacent keyframes (`role="presentation"`).
 */
export function useKeyframeTrackSegment(options: UseKeyframeTrackSegmentOptions): UseKeyframeTrackSegmentReturn {
  const ctx = options.track ?? injectKeyframeTrackContext();
  const element = useElement<HTMLElement>();
  const keyframeId = computed(() => toValue(options.keyframeId));
  const samples = computed(() => toValue(options.samples) ?? 0);

  const startIndex = computed(() => ctx.indexById.value.get(keyframeId.value) ?? -1);
  const start = computed(() => ctx.keyframes.value[startIndex.value]);
  const end = computed(() => {
    const i = startIndex.value;
    return i === -1 ? undefined : ctx.keyframes.value[i + 1];
  });
  const visible = computed(() => Boolean(start.value && end.value));
  const isSelected = computed(() => ctx.selectedId.value === keyframeId.value);

  const left = computed(() => (start.value ? ctx.projection(start.value.time) : 0));
  const right = computed(() => (end.value ? ctx.projection(end.value.time) : left.value));
  const width = computed(() => Math.abs(right.value - left.value));

  const path = computed<string>(() => {
    const a = start.value;
    const b = end.value;
    const n = samples.value;
    if (!a || !b || n < 2) return '';
    const x0 = ctx.projection(a.time);
    const x1 = ctx.projection(b.time);
    const h = ctx.laneHeight.value || 1;
    const va = ctx.valueAxis.value;
    const segs: string[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const time = a.time + (b.time - a.time) * t;
      const x = x0 + (x1 - x0) * t;
      const value = ctx.sampleAt(time);
      const y = va
        ? ctx.projectValue(value)
        : h - normalizeValue(value, a.value, b.value) * h;
      segs.push(`${i === 0 ? 'M' : 'L'}${round(x, 2)},${round(y, 2)}`);
    }
    return segs.join(' ');
  });

  const segment = definePart(() => ({
    role: 'presentation' as const,
    'data-keyframe-track-segment': '',
    'data-segment': '',
    'data-selected': isSelected.value ? '' : undefined,
    'data-disabled': ctx.disabled.value ? '' : undefined,
    style: {
      left: `${Math.min(left.value, right.value)}px`,
      width: `${width.value}px`,
    },
    onPointerdown: () => {
      if (!ctx.disabled.value) ctx.select(keyframeId.value);
    },
  }), element.setRef);

  return {
    element: element.el,
    visible,
    start,
    end,
    selected: isSelected,
    width,
    path,
    parts: { segment },
  };
}

export interface UseKeyframeTrackEasingEditorOptions {
  track?: UseKeyframeTrackReturn;
  samples?: MaybeRefOrGetter<number | undefined>;
}

export interface UseKeyframeTrackEasingEditorReturn {
  element: Readonly<ShallowRef<HTMLElement | null>>;
  visible: ComputedRef<boolean>;
  selected: ComputedRef<KeyframeTrackKeyframeData | null>;
  anchors: ComputedRef<CurveEditorAnchor[]>;
  sample: (x: number) => number;
  toLUT: (n?: number) => Float32Array;
  parts: {
    editor: Part;
  };
}

/**
 * Embedded `CurveEditor` (`interpolation="bezier"`) bound to the selected
 * keyframe's outgoing segment easing (`[x1, y1, x2, y2]`).
 */
export function useKeyframeTrackEasingEditor(
  options: UseKeyframeTrackEasingEditorOptions = {},
): UseKeyframeTrackEasingEditorReturn {
  const ctx = options.track ?? injectKeyframeTrackContext();

  const selected = computed<KeyframeTrackKeyframeData | null>(() => {
    const id = ctx.selectedId.value;
    if (id === null) return null;
    const i = ctx.indexById.value.get(id) ?? -1;
    const list = ctx.keyframes.value;
    if (i === -1 || i >= list.length - 1) return null;
    return list[i]!;
  });

  const visible = computed(() => selected.value !== null);

  function buildSeedAnchors(kf: KeyframeTrackKeyframeData | null): CurveEditorAnchor[] {
    const e = kf?.easing ?? DEFAULT_KEYFRAME_EASING;
    const [x1, y1, x2, y2] = e;
    return [
      { id: 'kf-easing-start', x: 0, y: 0, outHandle: { x: x1, y: y1 } },
      { id: 'kf-easing-end', x: 1, y: 1, inHandle: { x: x2 - 1, y: y2 - 1 } },
    ];
  }

  const localAnchors = shallowRef<CurveEditorAnchor[]>(buildSeedAnchors(selected.value));

  watch(
    () => {
      const kf = selected.value;
      const e = kf?.easing ?? DEFAULT_KEYFRAME_EASING;
      return `${kf?.id ?? ''}:${e[0]},${e[1]},${e[2]},${e[3]}`;
    },
    () => {
      localAnchors.value = buildSeedAnchors(selected.value);
    },
  );

  function commitAnchors(anchors: CurveEditorAnchor[]): void {
    const kf = selected.value;
    if (!kf || anchors.length < 2) return;
    const startA = anchors[0]!;
    const endA = anchors[anchors.length - 1]!;
    const x1 = startA.outHandle ? startA.x + startA.outHandle.x : 0;
    const y1 = startA.outHandle ? startA.y + startA.outHandle.y : 0;
    const x2 = endA.inHandle ? endA.x + endA.inHandle.x : 1;
    const y2 = endA.inHandle ? endA.y + endA.inHandle.y : 1;
    ctx.setEasing(kf.id, [x1, y1, x2, y2]);
  }

  const curve = useCurveEditor({
    modelValue: () => localAnchors.value,
    onChange: (next) => {
      localAnchors.value = next;
    },
    onCommit: commitAnchors,
    interpolation: 'bezier',
    samples: () => toValue(options.samples) ?? 256,
    disabled: () => ctx.disabled.value,
    dir: () => ctx.direction.value,
    agent: false,
  });

  provideCurveEditorContext(curve);

  const extraPart = definePart(() => ({
    'data-easing-editor': '',
    'data-keyframe-track-easing-editor': '',
  }));

  const editor = computed(() => mergeParts(curve.parts.root.value, extraPart.value));

  return {
    element: curve.element,
    visible,
    selected,
    anchors: curve.anchors,
    sample: curve.sample,
    toLUT: curve.toLUT,
    parts: { editor },
  };
}

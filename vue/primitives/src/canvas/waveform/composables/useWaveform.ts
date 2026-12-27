import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { CSSProperties, ComputedRef, MaybeRefOrGetter, Ref, ShallowRef } from 'vue';
import type { Part } from '../../../core/parts';
import type { WaveformRegionContext } from './context';
import type {
  WaveformBar,
  WaveformDirection,
  WaveformMode,
  WaveformPeaksRange,
  WaveformProjection,
  WaveformRegionData,
  WaveformRegionEdge,
  WaveformTimeFormatter,
} from './utils';
import { clamp } from '@robonen/stdlib';
import { useControllable, useElementSize } from '@robonen/vue';
import {
  computed,
  isReadonly as isReadonlyRef,
  isRef,
  onScopeDispose,
  readonly,
  shallowRef,
  toValue,
  watch,
} from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { definePart, useElement } from '../../../core/parts';
import { usePointerDrag } from '../../../internal/pointer-drag';
import { formatClock, useScale } from '../../../internal/scale';
import { buildSmoothPath } from '../../../internal/spline';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { useId } from '../../../utilities/config-provider/useId';
import { buildBars, buildPathPoints } from './utils';

export type WaveformChangeReason = 'seek' | 'keyboard' | 'region' | 'api' | 'reset';

function isSameRegions(a: WaveformRegionData[], b: WaveformRegionData[]): boolean {
  if (a === b)
    return true;
  if (a.length !== b.length)
    return false;
  for (let i = 0; i < a.length; i++) {
    const ra = a[i]!;
    const rb = b[i]!;
    if (
      ra.id !== rb.id
      || ra.start !== rb.start
      || ra.end !== rb.end
      || ra.label !== rb.label
      || ra.color !== rb.color
    ) {
      return false;
    }
  }
  return true;
}

export interface UseWaveformOptions {
  /** Per-sample amplitudes. @default [] */
  peaks?: MaybeRefOrGetter<ArrayLike<number> | undefined>;
  /** Amplitude convention (`'-1..1'` or `'0..1'`). @default '-1..1' */
  peaksRange?: MaybeRefOrGetter<WaveformPeaksRange | undefined>;
  /** Total media duration in seconds. @default 0 */
  duration?: MaybeRefOrGetter<number | undefined>;
  /** Controlled playback time in seconds (`v-model:current-time`). */
  currentTime?: MaybeRefOrGetter<number | undefined>;
  /** Uncontrolled initial playback time in seconds. @default 0 */
  defaultCurrentTime?: MaybeRefOrGetter<number | undefined>;
  /** Controlled regions (`v-model:regions`). */
  regions?: MaybeRefOrGetter<WaveformRegionData[] | undefined>;
  /** Uncontrolled initial regions. @default [] */
  defaultRegions?: MaybeRefOrGetter<WaveformRegionData[] | undefined>;
  /** Left edge of visible window in seconds. @default 0 */
  offset?: MaybeRefOrGetter<number | undefined>;
  /** Horizontal zoom in pixels-per-second (`0` = fit). @default 0 */
  zoom?: MaybeRefOrGetter<number | undefined>;
  /** Bar thickness in pixels. @default 2 */
  barWidth?: MaybeRefOrGetter<number | undefined>;
  /** Gap between bars in pixels. @default 1 */
  barGap?: MaybeRefOrGetter<number | undefined>;
  /** Body render strategy. @default 'bars' */
  mode?: MaybeRefOrGetter<WaveformMode | undefined>;
  /** Press-drag marquees a new region instead of scrubbing. @default false */
  createRegionOnDrag?: MaybeRefOrGetter<boolean | undefined>;
  /** Keyboard step in seconds (`0` = 1 pixel of time). @default 0 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Large keyboard step (`Shift+Arrow`) in seconds. */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  /** Default formatter for cursor `aria-valuetext`. @default formatClock */
  timeFormatter?: MaybeRefOrGetter<WaveformTimeFormatter | undefined>;
  /** Async peaks loading flag. @default false */
  loading?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<WaveformDirection | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeTimeChange?: (time: number, details: ChangeDetails<WaveformChangeReason>) => void;
  onTimeChange?: (time: number, details: ChangeDetails<WaveformChangeReason>) => void;
  onRegionsChange?: (regions: WaveformRegionData[], details: ChangeDetails<WaveformChangeReason>) => void;
  onSeekCommit?: (time: number) => void;
  onRegionCreate?: (region: WaveformRegionData) => void;
  onRegionUpdate?: (region: WaveformRegionData) => void;
  onRegionRemove?: (id: string) => void;
}

export interface UseWaveformReturn {
  peaks: ComputedRef<ArrayLike<number>>;
  signed: ComputedRef<boolean>;
  duration: ComputedRef<number>;
  currentTime: ComputedRef<number>;
  regions: ComputedRef<WaveformRegionData[]>;
  width: Ref<number>;
  direction: ComputedRef<WaveformDirection>;
  dir: ComputedRef<WaveformDirection>;
  disabled: ComputedRef<boolean>;
  mode: ComputedRef<WaveformMode>;
  step: ComputedRef<number>;
  largeStep: ComputedRef<number>;
  timeFormatter: ComputedRef<WaveformTimeFormatter>;
  window: ComputedRef<readonly [number, number]>;
  windowSpan: ComputedRef<number>;
  projection: WaveformProjection;
  buckets: ComputedRef<WaveformBar[]>;
  isEmpty: ComputedRef<boolean>;
  loading: ComputedRef<boolean>;
  preview: ComputedRef<{ active: boolean; start: number; end: number }>;
  cursorEl: Readonly<ShallowRef<HTMLElement | null>>;
  element: ShallowRef<HTMLElement | null>;
  seek: (seconds: number, commit?: boolean) => void;
  addRegion: (region: Partial<WaveformRegionData> & { start: number; end: number }) => string;
  updateRegion: (id: string, patch: Partial<Omit<WaveformRegionData, 'id'>>, commit?: boolean) => void;
  removeRegion: (id: string) => void;
  reset: () => void;
  registerCursor: (el: HTMLElement | null) => void;
  parts: { root: Part };
}

export function useWaveform(options: UseWaveformOptions = {}): UseWaveformReturn {
  const element = useElement<HTMLElement>();
  const { width } = useElementSize(element.el);
  const direction = useDirection(() => toValue(options.dir));
  const idBase = useId(undefined, 'waveform-region').value;
  let regionSeq = 0;
  function nextRegionId(): string {
    return `${idBase}-${++regionSeq}`;
  }

  const peaks = computed<ArrayLike<number>>(() => toValue(options.peaks) ?? []);
  const signed = computed<boolean>(() => (toValue(options.peaksRange) ?? '-1..1') === '-1..1');
  const duration = computed<number>(() => toValue(options.duration) ?? 0);
  const offset = computed<number>(() => toValue(options.offset) ?? 0);
  const zoom = computed<number>(() => toValue(options.zoom) ?? 0);
  const barWidth = computed<number>(() => toValue(options.barWidth) ?? 2);
  const barGap = computed<number>(() => toValue(options.barGap) ?? 1);
  const mode = computed<WaveformMode>(() => toValue(options.mode) ?? 'bars');
  const createRegionOnDrag = computed<boolean>(() => toValue(options.createRegionOnDrag) === true);
  const timeFormatter = computed<WaveformTimeFormatter>(() => toValue(options.timeFormatter) ?? formatClock);
  const loading = computed<boolean>(() => toValue(options.loading) === true);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);

  const seedTime = toValue(options.defaultCurrentTime) ?? 0;
  const timeSource = options.currentTime;
  const timeWritable = isRef(timeSource) && !isReadonlyRef(timeSource)
    ? (timeSource as Ref<number | undefined>)
    : undefined;

  const timeModel = useControllable<number, WaveformChangeReason>({
    value: () => toValue(options.currentTime),
    defaultValue: seedTime,
    onBeforeChange: options.onBeforeTimeChange,
    onChange: (val, details) => {
      if (timeWritable)
        timeWritable.value = val;
      options.onTimeChange?.(val, details);
    },
  });

  const seedRegions: WaveformRegionData[] = (toValue(options.defaultRegions) ?? []).map(r => ({ ...r }));
  const regSource = options.regions;
  const regWritable = isRef(regSource) && !isReadonlyRef(regSource)
    ? (regSource as Ref<WaveformRegionData[] | undefined>)
    : undefined;

  const regionsModel = useControllable<WaveformRegionData[], WaveformChangeReason>({
    value: () => toValue(options.regions),
    defaultValue: seedRegions,
    equals: isSameRegions,
    onChange: (val, details) => {
      if (regWritable)
        regWritable.value = val;
      options.onRegionsChange?.(val, details);
    },
  });

  const isEmpty = computed<boolean>(() => duration.value <= 0 || peaks.value.length === 0);

  const windowRange = computed<readonly [number, number]>(() => {
    const start = offset.value > 0 ? offset.value : 0;
    const dur = duration.value;
    if (dur <= 0)
      return [0, 0];
    if (zoom.value > 0) {
      const w = width.value;
      const span = w > 0 ? w / zoom.value : dur - start;
      const end = Math.min(start + span, dur);
      return [start, end > start ? end : start];
    }
    return [start, dur];
  });

  const scale = useScale({
    domain: windowRange,
    range: () => [0, width.value] as const,
    rtl: () => direction.value === 'rtl',
    clamp: true,
  });

  const projection: WaveformProjection = {
    scale: scale.scale,
    invert: scale.invert,
  };

  const pxToTime = computed(() => {
    const ppu = scale.pxPerUnit.value;
    return ppu > 0 ? 1 / ppu : 0;
  });
  const resolvedStep = computed(() => {
    const s = toValue(options.step) ?? 0;
    return s > 0 ? s : (pxToTime.value || 0.01);
  });
  const resolvedLargeStep = computed(() => {
    const ls = toValue(options.largeStep);
    return ls !== undefined && ls > 0 ? ls : resolvedStep.value * 10;
  });

  const buckets = computed<WaveformBar[]>(() => {
    if (mode.value !== 'bars')
      return [];
    const w = width.value;
    if (w <= 0 || isEmpty.value)
      return [];
    const len = peaks.value.length;
    const [ws, we] = windowRange.value;
    const dur = duration.value;
    const sampleStart = dur > 0 ? Math.floor((ws / dur) * len) : 0;
    const sampleEnd = dur > 0 ? Math.ceil((we / dur) * len) : len;
    return buildBars(peaks.value, w, barWidth.value, barGap.value, signed.value, sampleStart, sampleEnd);
  });

  function clampTime(t: number): number {
    return clamp(Number.isFinite(t) ? t : 0, 0, duration.value > 0 ? duration.value : 0);
  }

  const currentTime = computed<number>(() => clampTime(timeModel.value.value));
  const regions = computed<WaveformRegionData[]>(() => regionsModel.value.value);

  function seek(
    seconds: number,
    commit = false,
    details: ChangeInit<WaveformChangeReason> = { reason: 'seek', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const next = clampTime(seconds);
    const changed = timeModel.set(next, details);
    if (commit)
      options.onSeekCommit?.(next);
    return changed;
  }

  function addRegion(
    region: Partial<WaveformRegionData> & { start: number; end: number },
    details: ChangeInit<WaveformChangeReason> = { reason: 'region', source: 'user' },
  ): string {
    const id = region.id ?? nextRegionId();
    let start = clampTime(region.start);
    let end = clampTime(region.end);
    if (end < start)
      [start, end] = [end, start];
    const created: WaveformRegionData = { id, start, end, label: region.label, color: region.color };
    regionsModel.set([...regions.value, created], details);
    options.onRegionCreate?.(created);
    return id;
  }

  function updateRegion(
    id: string,
    patch: Partial<Omit<WaveformRegionData, 'id'>>,
    commit = false,
    details: ChangeInit<WaveformChangeReason> = { reason: 'region', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const list = regions.value;
    const idx = list.findIndex(r => r.id === id);
    if (idx === -1)
      return false;
    const prev = list[idx]!;
    let start = patch.start !== undefined && patch.start !== null ? clampTime(patch.start) : prev.start;
    let end = patch.end !== undefined && patch.end !== null ? clampTime(patch.end) : prev.end;
    if (end < start)
      [start, end] = [end, start];
    const merged: WaveformRegionData = {
      ...prev,
      start,
      end,
      label: patch.label !== undefined ? patch.label : prev.label,
      color: patch.color !== undefined ? patch.color : prev.color,
    };
    if (
      merged.start === prev.start
      && merged.end === prev.end
      && merged.label === prev.label
      && merged.color === prev.color
    ) {
      if (commit)
        options.onRegionUpdate?.(merged);
      return false;
    }
    const next = list.slice();
    next[idx] = merged;
    const changed = regionsModel.set(next, details);
    if (commit)
      options.onRegionUpdate?.(merged);
    return changed;
  }

  function removeRegion(
    id: string,
    details: ChangeInit<WaveformChangeReason> = { reason: 'region', source: 'user' },
  ): boolean {
    if (disabled.value)
      return false;
    const list = regions.value;
    if (!list.some(r => r.id === id))
      return false;
    const changed = regionsModel.set(list.filter(r => r.id !== id), details);
    if (changed)
      options.onRegionRemove?.(id);
    return changed;
  }

  function reset(): void {
    timeModel.set(seedTime, { reason: 'reset', source: 'api' });
    regionsModel.set(seedRegions.map(r => ({ ...r })), { reason: 'reset', source: 'api' });
  }

  const cursorEl = shallowRef<HTMLElement | null>(null);
  function registerCursor(el: HTMLElement | null): void {
    cursorEl.value = el;
  }

  const previewActive = shallowRef(false);
  const previewStart = shallowRef(0);
  const previewEnd = shallowRef(0);
  let pendingRegion = false;

  function timeFromClientX(clientX: number, rect?: DOMRect): number {
    const r = rect ?? element.el.value?.getBoundingClientRect();
    if (!r || r.width === 0)
      return 0;
    return projection.invert(clientX - r.left);
  }

  let gestureRect: DOMRect | undefined;

  usePointerDrag(() => element.el.value, {
    axis: 'x',
    threshold: createRegionOnDrag.value ? 3 : 0,
    disabled: () => disabled.value || isEmpty.value,
    preventDefault: true,
    onStart: (state) => {
      if (disabled.value || isEmpty.value)
        return false;
      gestureRect = element.el.value?.getBoundingClientRect();
      if (createRegionOnDrag.value) {
        const t = timeFromClientX(state.startPoint.x, gestureRect);
        previewStart.value = t;
        previewEnd.value = t;
        previewActive.value = true;
        pendingRegion = true;
      }
      else {
        seek(timeFromClientX(state.startPoint.x, gestureRect));
      }
      return undefined;
    },
    onMove: (state, event) => {
      const t = timeFromClientX(state.point.x, gestureRect);
      if (pendingRegion)
        previewEnd.value = t;
      else seek(t, false, { reason: 'seek', source: 'user', event });
    },
    onEnd: () => {
      gestureRect = undefined;
      if (pendingRegion) {
        previewActive.value = false;
        pendingRegion = false;
      }
    },
    onCommit: () => {
      if (createRegionOnDrag.value) {
        const a = previewStart.value;
        const b = previewEnd.value;
        if (Math.abs(b - a) > 0)
          addRegion({ start: Math.min(a, b), end: Math.max(a, b) });
      }
      else {
        options.onSeekCommit?.(currentTime.value);
      }
    },
  });

  const windowSpan = computed(() => {
    const [ws, we] = windowRange.value;
    const span = we - ws;
    return span > 0 ? span : duration.value;
  });

  const preview = computed(() => ({
    active: previewActive.value,
    start: previewStart.value,
    end: previewEnd.value,
  }));

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    return {
      role: 'group' as const,
      'aria-label': isLabelled ? undefined : 'Audio waveform',
      dir: direction.value,
      'data-waveform-root': '',
      'aria-disabled': disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-empty': isEmpty.value ? '' : undefined,
      'data-loading': loading.value ? '' : undefined,
      'data-creating': previewActive.value ? '' : undefined,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'waveform',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        duration: duration.value,
        currentTime: Math.round(currentTime.value * 1000) / 1000,
        regionCount: regions.value.length,
        empty: isEmpty.value,
        loading: loading.value,
        mode: mode.value,
      }),
      actions: {
        seek: (seconds: number) =>
          seek(Number(seconds), true, { reason: 'api', source: 'agent' }),
        addRegion: (region: Partial<WaveformRegionData> & { start: number; end: number }) =>
          addRegion(region, { reason: 'api', source: 'agent' }),
        updateRegion: (id: string, patch: Partial<Omit<WaveformRegionData, 'id'>>) =>
          updateRegion(String(id), patch, true, { reason: 'api', source: 'agent' }),
        removeRegion: (id: string) =>
          removeRegion(String(id), { reason: 'api', source: 'agent' }),
      },
    });
  }

  return {
    peaks,
    signed,
    duration,
    currentTime,
    regions,
    width,
    direction,
    dir: direction,
    disabled,
    mode,
    step: resolvedStep,
    largeStep: resolvedLargeStep,
    timeFormatter,
    window: windowRange,
    windowSpan,
    projection,
    buckets,
    isEmpty,
    loading,
    preview,
    cursorEl,
    element: element.el,
    seek: (seconds: number, commit = false) => { seek(seconds, commit); },
    addRegion: (region: Partial<WaveformRegionData> & { start: number; end: number }) => addRegion(region),
    updateRegion: (id: string, patch: Partial<Omit<WaveformRegionData, 'id'>>, commit = false) => {
      updateRegion(id, patch, commit);
    },
    removeRegion: (id: string) => { removeRegion(id); },
    reset,
    registerCursor,
    parts: { root },
  };
}

export interface UseWaveformBarsOptions {
  waveform: Pick<UseWaveformReturn, 'buckets'>;
}

export function formatWaveformBarStyle(bar: WaveformBar): CSSProperties {
  const style = {
    position: 'absolute',
    left: `${bar.x}px`,
    width: `${bar.width}px`,
    height: `${bar.height * 100}%`,
    top: '50%',
    transform: 'translateY(-50%)',
    '--waveform-bar': String(bar.height),
  } satisfies Record<string, string>;
  return style as unknown as CSSProperties;
}

export function useWaveformBars(options: UseWaveformBarsOptions) {
  const { waveform } = options;
  const element = useElement<HTMLElement>();

  const barsPart = definePart(() => ({
    role: 'presentation' as const,
    'aria-hidden': 'true' as const,
    'data-waveform-bars': '',
    style: { position: 'relative' as const },
  }), element.setRef);

  return {
    bars: waveform.buckets,
    barStyle: formatWaveformBarStyle,
    element: element.el,
    parts: { bars: barsPart },
  };
}

export interface UseWaveformPathOptions {
  waveform: Pick<
    UseWaveformReturn,
    'isEmpty' | 'window' | 'duration' | 'peaks' | 'signed'
  >;
  samples?: MaybeRefOrGetter<number | undefined>;
  tension?: MaybeRefOrGetter<number | undefined>;
  filled?: MaybeRefOrGetter<boolean | undefined>;
  svgElement?: MaybeRefOrGetter<boolean | undefined>;
}

export function useWaveformPath(options: UseWaveformPathOptions) {
  const { waveform } = options;
  const element = useElement<Element>();
  const { width, height } = useElementSize(element.el);

  const d = computed<string>(() => {
    const w = width.value;
    const h = height.value;
    if (w <= 0 || h <= 0 || waveform.isEmpty.value)
      return '';
    const [ws, we] = waveform.window.value;
    const dur = waveform.duration.value;
    const len = waveform.peaks.value.length;
    const sampleStart = dur > 0 ? Math.floor((ws / dur) * len) : 0;
    const sampleEnd = dur > 0 ? Math.ceil((we / dur) * len) : len;
    const samples = toValue(options.samples) ?? 256;
    const tension = toValue(options.tension) ?? 0;
    const filled = toValue(options.filled) ?? true;
    const top = buildPathPoints(waveform.peaks.value, w, h, samples, waveform.signed.value, sampleStart, sampleEnd);
    if (top.length === 0)
      return '';
    if (!filled)
      return buildSmoothPath(top, tension);
    const mid = h / 2;
    const bottom = top.map(p => ({ x: p.x, y: mid + (mid - p.y) })).reverse();
    const upper = buildSmoothPath(top, tension);
    const lowerFull = buildSmoothPath(bottom, tension);
    const lower = lowerFull.replace(/^M\s*([-\d.]+),([-\d.]+)/, 'L $1,$2');
    return `${upper} ${lower} Z`;
  });

  const pathPart = definePart(() => {
    const isSvg = toValue(options.svgElement) ?? true;
    return {
      'aria-hidden': 'true' as const,
      'data-waveform-path': '',
      preserveAspectRatio: isSvg ? 'none' : undefined,
      style: { display: 'block' as const },
    };
  }, element.setRef);

  return {
    d,
    element: element.el,
    parts: { path: pathPart },
  };
}

export interface UseWaveformCursorOptions {
  waveform: Pick<
    UseWaveformReturn,
    | 'currentTime' | 'duration' | 'isEmpty' | 'width' | 'projection'
    | 'direction' | 'disabled' | 'step' | 'largeStep' | 'window'
    | 'timeFormatter' | 'seek' | 'registerCursor'
  >;
  timeFormatter?: MaybeRefOrGetter<WaveformTimeFormatter | undefined>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useWaveformCursor(options: UseWaveformCursorOptions) {
  const { waveform } = options;
  const element = useElement<HTMLElement>();

  watch(element.el, (el) => {
    waveform.registerCursor(el);
  }, { immediate: true });

  onScopeDispose(() => {
    waveform.registerCursor(null);
  });

  const time = computed<number>(() => waveform.currentTime.value);
  const duration = computed<number>(() => (waveform.duration.value > 0 ? waveform.duration.value : 0));

  const offsetPx = computed<number>(() => {
    if (waveform.isEmpty.value || waveform.width.value <= 0)
      return 0;
    return waveform.projection.scale(time.value);
  });

  const positionStyle = computed(() => {
    const px = `${offsetPx.value}px`;
    if (waveform.direction.value === 'rtl')
      return { left: undefined, right: px };
    return { left: px, right: undefined };
  });

  function onKeydown(event: KeyboardEvent): void {
    if (waveform.disabled.value)
      return;
    const rtl = waveform.direction.value === 'rtl';
    const stepS = event.shiftKey ? waveform.largeStep.value : waveform.step.value;
    let delta: number;
    switch (event.key) {
      case 'ArrowRight':
        delta = rtl ? -stepS : stepS;
        break;
      case 'ArrowLeft':
        delta = rtl ? stepS : -stepS;
        break;
      case 'Home':
        event.preventDefault();
        waveform.seek(0, true);
        return;
      case 'End':
        event.preventDefault();
        waveform.seek(duration.value, true);
        return;
      case 'PageUp': {
        event.preventDefault();
        const [ws, we] = waveform.window.value;
        waveform.seek(time.value + (we - ws), true);
        return;
      }
      case 'PageDown': {
        event.preventDefault();
        const [ws, we] = waveform.window.value;
        waveform.seek(time.value - (we - ws), true);
        return;
      }
      default:
        return;
    }
    if (delta === 0)
      return;
    event.preventDefault();
    waveform.seek(time.value + delta, true);
  }

  const cursor = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    const hasVT = toValue(options.hasValueText) === true;
    const fmt = toValue(options.timeFormatter) ?? waveform.timeFormatter.value;

    return {
      role: 'slider' as const,
      tabindex: waveform.disabled.value ? -1 : 0,
      'aria-label': isLabelled ? undefined : 'Playback position',
      'aria-valuemin': 0,
      'aria-valuemax': duration.value,
      'aria-valuenow': time.value,
      'aria-valuetext': hasVT ? undefined : fmt(time.value),
      'aria-orientation': 'horizontal' as const,
      'aria-disabled': waveform.disabled.value || undefined,
      'data-waveform-cursor': '',
      'data-disabled': waveform.disabled.value ? '' : undefined,
      'data-empty': waveform.isEmpty.value ? '' : undefined,
      style: positionStyle.value,
      onKeydown,
    };
  }, element.setRef);

  return {
    time,
    offsetPx,
    element: element.el,
    parts: { cursor },
  };
}

export interface UseWaveformRegionOptions {
  waveform: Pick<
    UseWaveformReturn,
    | 'regions' | 'isEmpty' | 'projection' | 'direction' | 'timeFormatter'
    | 'disabled' | 'duration' | 'updateRegion' | 'removeRegion'
  >;
  regionId: MaybeRefOrGetter<string>;
  draggable?: MaybeRefOrGetter<boolean | undefined>;
}

export function useWaveformRegion(options: UseWaveformRegionOptions) {
  const { waveform } = options;
  const element = useElement<HTMLElement>();

  const id = computed<string>(() => toValue(options.regionId));
  const isDraggable = computed<boolean>(() => toValue(options.draggable) ?? true);
  const region = computed(() => waveform.regions.value.find(r => r.id === id.value));
  const start = computed<number>(() => region.value?.start ?? 0);
  const end = computed<number>(() => region.value?.end ?? 0);
  const selected = shallowRef(false);

  const leftPx = computed(() => (waveform.isEmpty.value ? 0 : waveform.projection.scale(start.value)));
  const rightPx = computed(() => (waveform.isEmpty.value ? 0 : waveform.projection.scale(end.value)));
  const sizePx = computed(() => Math.abs(rightPx.value - leftPx.value));

  const positionStyle = computed(() => {
    const w = `${sizePx.value}px`;
    const near = `${Math.min(leftPx.value, rightPx.value)}px`;
    if (waveform.direction.value === 'rtl')
      return { position: 'absolute' as const, top: '0', bottom: '0', left: undefined, right: near, width: w };
    return { position: 'absolute' as const, top: '0', bottom: '0', left: near, right: undefined, width: w };
  });

  const ariaLabel = computed(() => {
    const fmt = waveform.timeFormatter.value;
    const range = `${fmt(start.value)}–${fmt(end.value)}`;
    return region.value?.label ? `${region.value.label}, ${range}` : range;
  });

  function trim(edge: WaveformRegionEdge, seconds: number, commit = false): void {
    if (edge === 'start')
      waveform.updateRegion(id.value, { start: seconds }, commit);
    else waveform.updateRegion(id.value, { end: seconds }, commit);
  }

  function pxPerSecond(): number {
    const a = waveform.projection.scale(0);
    const b = waveform.projection.scale(1);
    return Math.abs(b - a);
  }

  let dragStart = 0;
  let dragEnd = 0;

  usePointerDrag(() => element.el.value, {
    axis: 'x',
    threshold: 3,
    disabled: () => waveform.disabled.value || !isDraggable.value,
    onStart: () => {
      if (waveform.disabled.value || !isDraggable.value)
        return false;
      dragStart = start.value;
      dragEnd = end.value;
      selected.value = true;
      return undefined;
    },
    onMove: (state) => {
      const ppu = pxPerSecond();
      if (ppu === 0)
        return;
      const dt = (waveform.direction.value === 'rtl' ? -state.total.x : state.total.x) / ppu;
      const dur = waveform.duration.value;
      const span = dragEnd - dragStart;
      let ns = dragStart + dt;
      if (ns < 0)
        ns = 0;
      if (ns + span > dur)
        ns = dur - span;
      waveform.updateRegion(id.value, { start: ns, end: ns + span });
    },
    onCommit: () => {
      const r = waveform.regions.value.find(x => x.id === id.value);
      if (r)
        waveform.updateRegion(id.value, { start: r.start, end: r.end }, true);
    },
  });

  function onKeydown(event: KeyboardEvent): void {
    if (waveform.disabled.value)
      return;
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        selected.value = !selected.value;
        break;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        waveform.removeRegion(id.value);
        break;
      default:
        break;
    }
  }

  const regionContext: WaveformRegionContext = {
    id,
    start,
    end,
    selected,
    trim,
  };

  const regionPart = definePart(() => ({
    role: 'group' as const,
    'aria-label': ariaLabel.value,
    'aria-disabled': waveform.disabled.value || undefined,
    'data-waveform-region': id.value,
    'data-selected': selected.value ? '' : undefined,
    'data-active': selected.value ? '' : undefined,
    'data-disabled': waveform.disabled.value ? '' : undefined,
    style: positionStyle.value,
    tabindex: waveform.disabled.value ? -1 : 0,
    onKeydown,
    onFocus: () => {
      selected.value = true;
    },
  }), element.setRef);

  return {
    region,
    start,
    end,
    selected: readonly(selected),
    regionContext,
    element: element.el,
    parts: { region: regionPart },
  };
}

export interface UseWaveformRegionHandleOptions {
  waveform: Pick<
    UseWaveformReturn,
    | 'duration' | 'timeFormatter' | 'projection' | 'element'
    | 'disabled' | 'direction' | 'step' | 'largeStep'
  >;
  region: WaveformRegionContext;
  edge: MaybeRefOrGetter<WaveformRegionEdge>;
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  hasValueText?: MaybeRefOrGetter<boolean | undefined>;
}

export function useWaveformRegionHandle(options: UseWaveformRegionHandleOptions) {
  const { waveform, region } = options;
  const element = useElement<HTMLElement>();

  const currentEdge = computed<WaveformRegionEdge>(() => toValue(options.edge));
  const value = computed<number>(() =>
    currentEdge.value === 'start' ? region.start.value : region.end.value);
  const duration = computed<number>(() => (waveform.duration.value > 0 ? waveform.duration.value : 0));

  function timeFromClientX(clientX: number): number {
    const rootRect = waveform.element.value?.getBoundingClientRect();
    if (!rootRect)
      return value.value;
    return waveform.projection.invert(clientX - rootRect.left);
  }

  usePointerDrag(() => element.el.value, {
    axis: 'x',
    threshold: 0,
    disabled: () => waveform.disabled.value,
    stopPropagation: true,
    onStart: () => {
      if (waveform.disabled.value)
        return false;
      return undefined;
    },
    onMove: (state) => {
      region.trim(currentEdge.value, timeFromClientX(state.point.x));
    },
    onCommit: () => {
      region.trim(currentEdge.value, value.value, true);
    },
  });

  function onKeydown(event: KeyboardEvent): void {
    if (waveform.disabled.value)
      return;
    const rtl = waveform.direction.value === 'rtl';
    const stepS = event.shiftKey ? waveform.largeStep.value : waveform.step.value;
    let delta: number;
    switch (event.key) {
      case 'ArrowRight':
        delta = rtl ? -stepS : stepS;
        break;
      case 'ArrowLeft':
        delta = rtl ? stepS : -stepS;
        break;
      case 'Home':
        event.preventDefault();
        region.trim(currentEdge.value, 0, true);
        return;
      case 'End':
        event.preventDefault();
        region.trim(currentEdge.value, duration.value, true);
        return;
      default:
        return;
    }
    if (delta === 0)
      return;
    event.preventDefault();
    event.stopPropagation();
    region.trim(currentEdge.value, value.value + delta, true);
  }

  const handle = definePart(() => {
    const e = currentEdge.value;
    const isLabelled = toValue(options.labelled) === true;
    const hasVT = toValue(options.hasValueText) === true;

    return {
      role: 'slider' as const,
      'data-edge': e,
      tabindex: waveform.disabled.value ? -1 : 0,
      'aria-label': isLabelled ? undefined : (e === 'start' ? 'Region start' : 'Region end'),
      'aria-valuemin': 0,
      'aria-valuemax': duration.value,
      'aria-valuenow': value.value,
      'aria-valuetext': hasVT ? undefined : waveform.timeFormatter.value(value.value),
      'aria-orientation': 'horizontal' as const,
      'aria-disabled': waveform.disabled.value || undefined,
      'data-disabled': waveform.disabled.value ? '' : undefined,
      onKeydown,
    };
  }, element.setRef);

  return {
    edge: currentEdge,
    value,
    element: element.el,
    parts: { handle },
  };
}

export interface UseWaveformSelectionPreviewOptions {
  waveform: Pick<UseWaveformReturn, 'preview' | 'projection' | 'direction'>;
}

export function useWaveformSelectionPreview(options: UseWaveformSelectionPreviewOptions) {
  const { waveform } = options;
  const element = useElement<HTMLElement>();

  const active = computed<boolean>(() => waveform.preview.value.active);

  const geometry = computed(() => {
    const { start, end } = waveform.preview.value;
    const a = waveform.projection.scale(start);
    const b = waveform.projection.scale(end);
    const left = Math.min(a, b);
    const width = Math.abs(b - a);
    return { left, width, start: Math.min(start, end), end: Math.max(start, end) };
  });

  const positionStyle = computed(() => {
    const g = geometry.value;
    const w = `${g.width}px`;
    if (waveform.direction.value === 'rtl')
      return { position: 'absolute' as const, top: '0', bottom: '0', left: undefined, right: `${g.left}px`, width: w };
    return { position: 'absolute' as const, top: '0', bottom: '0', left: `${g.left}px`, right: undefined, width: w };
  });

  const preview = definePart(() => ({
    'aria-hidden': 'true' as const,
    'data-waveform-selection-preview': '',
    style: positionStyle.value,
  }), element.setRef);

  return {
    active,
    geometry,
    element: element.el,
    parts: { preview },
  };
}

export interface UseWaveformEmptyOptions {
  waveform: Pick<UseWaveformReturn, 'isEmpty' | 'loading'>;
  whileLoading?: MaybeRefOrGetter<boolean | undefined>;
}

export function useWaveformEmpty(options: UseWaveformEmptyOptions) {
  const { waveform } = options;
  const element = useElement<HTMLElement>();

  const visible = computed<boolean>(() =>
    waveform.isEmpty.value || ((toValue(options.whileLoading) ?? true) && waveform.loading.value));

  const empty = definePart(() => ({
    'data-waveform-empty': '',
    'data-loading': waveform.loading.value ? '' : undefined,
    'aria-busy': waveform.loading.value || undefined,
  }), element.setRef);

  return {
    visible,
    isEmpty: waveform.isEmpty,
    loading: waveform.loading,
    element: element.el,
    parts: { empty },
  };
}

import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { Tick, TickKind } from '../../../internal/scale';
import type { TimeRulerDirection, TimeRulerMode } from './utils';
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
import { useScale } from '../../../internal/scale';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { formatTimeForMode, modeToTickKind, tickFormatFor } from './utils';

export type TimeRulerChangeReason = 'pan' | 'zoom' | 'keyboard' | 'wheel' | 'bounds' | 'api' | 'reset';

const VISUALLY_HIDDEN_STYLE = Object.freeze({
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: '0',
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  border: '0',
});

export interface UseTimeRulerOptions {
  /** Controlled left-edge time in seconds (`v-model:offset`). */
  offset?: MaybeRefOrGetter<number | undefined>;
  /** Uncontrolled initial offset in seconds. @default 0 */
  defaultOffset?: MaybeRefOrGetter<number | undefined>;
  /** Controlled zoom in pixels-per-second (`v-model:zoom`). */
  zoom?: MaybeRefOrGetter<number | undefined>;
  /** Uncontrolled initial zoom in pixels-per-second. @default 100 */
  defaultZoom?: MaybeRefOrGetter<number | undefined>;
  /** Total content duration in seconds. @default 0 */
  duration?: MaybeRefOrGetter<number | undefined>;
  /** Frame rate used by `'timecode'` / `'frames'` modes. @default 30 */
  fps?: MaybeRefOrGetter<number | undefined>;
  /** How tick labels are rendered. @default 'seconds' */
  mode?: MaybeRefOrGetter<TimeRulerMode | undefined>;
  /** Use drop-frame timecode labels. @default false */
  dropFrame?: MaybeRefOrGetter<boolean | undefined>;
  /** Minimum zoom in pixels-per-second. @default 1 */
  minZoom?: MaybeRefOrGetter<number | undefined>;
  /** Maximum zoom in pixels-per-second. @default 4000 */
  maxZoom?: MaybeRefOrGetter<number | undefined>;
  /** Disable all interaction. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: MaybeRefOrGetter<TimeRulerDirection | undefined>;
  /** Target pixel spacing between adjacent ticks. @default 80 */
  targetDensity?: MaybeRefOrGetter<number | undefined>;
  /** Make the ruler focusable and enable keyboard layer. @default false */
  focusable?: MaybeRefOrGetter<boolean | undefined>;
  /** Enable wheel panning and `ctrl`/`cmd`+wheel zoom. @default false */
  wheel?: MaybeRefOrGetter<boolean | undefined>;
  /** Enable horizontal drag-to-pan. @default false */
  draggable?: MaybeRefOrGetter<boolean | undefined>;
  /** Whether the consumer provided an explicit `aria-label` or `aria-labelledby`. @default false */
  labelled?: MaybeRefOrGetter<boolean | undefined>;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
  onBeforeOffsetChange?: (offset: number, details: ChangeDetails<TimeRulerChangeReason>) => void;
  onOffsetChange?: (offset: number, details: ChangeDetails<TimeRulerChangeReason>) => void;
  onBeforeZoomChange?: (zoom: number, details: ChangeDetails<TimeRulerChangeReason>) => void;
  onZoomChange?: (zoom: number, details: ChangeDetails<TimeRulerChangeReason>) => void;
  onPanCommit?: (offset: number) => void;
  onZoomCommit?: (zoom: number) => void;
  onRangeChange?: (range: [number, number]) => void;
}

export function useTimeRuler(options: UseTimeRulerOptions = {}) {
  const element = useElement<HTMLElement>();
  const { width } = useElementSize(element.el);

  const direction = useDirection(() => toValue(options.dir));
  const isRtl = computed<boolean>(() => direction.value === 'rtl');
  const duration = computed<number>(() => toValue(options.duration) ?? 0);
  const fps = computed<number>(() => toValue(options.fps) ?? 30);
  const mode = computed<TimeRulerMode>(() => toValue(options.mode) ?? 'seconds');
  const dropFrame = computed<boolean>(() => toValue(options.dropFrame) === true);
  const minZoom = computed<number>(() => toValue(options.minZoom) ?? 1);
  const maxZoom = computed<number>(() => toValue(options.maxZoom) ?? 4000);
  const disabled = computed<boolean>(() => toValue(options.disabled) === true);
  const targetDensity = computed<number>(() => toValue(options.targetDensity) ?? 80);
  const focusable = computed<boolean>(() => toValue(options.focusable) === true);
  const wheel = computed<boolean>(() => toValue(options.wheel) === true);
  const draggable = computed<boolean>(() => toValue(options.draggable) === true);

  const seedOffset = Math.max(0, toValue(options.defaultOffset) ?? 0);
  const offsetSource = options.offset;
  const offsetWritable = isRef(offsetSource) && !isReadonlyRef(offsetSource)
    ? (offsetSource as Ref<number | undefined>)
    : undefined;

  const offsetModel = useControllable<number, TimeRulerChangeReason>({
    value: () => toValue(options.offset),
    defaultValue: seedOffset,
    onBeforeChange: options.onBeforeOffsetChange,
    onChange: (val, details) => {
      if (offsetWritable)
        offsetWritable.value = val;
      options.onOffsetChange?.(val, details);
    },
  });

  const seedZoom = clamp(toValue(options.defaultZoom) ?? 100, minZoom.value, maxZoom.value);
  const zoomSource = options.zoom;
  const zoomWritable = isRef(zoomSource) && !isReadonlyRef(zoomSource)
    ? (zoomSource as Ref<number | undefined>)
    : undefined;

  const zoomModel = useControllable<number, TimeRulerChangeReason>({
    value: () => {
      const z = toValue(options.zoom);
      return z === undefined ? undefined : clamp(z, minZoom.value, maxZoom.value);
    },
    defaultValue: seedZoom,
    onBeforeChange: options.onBeforeZoomChange,
    onChange: (val, details) => {
      if (zoomWritable)
        zoomWritable.value = val;
      options.onZoomChange?.(val, details);
    },
  });

  const offset = computed<number>({
    get: () => offsetModel.value.value,
    set: v => setOffset(v, { reason: 'api', source: 'api' }),
  });

  const zoom = computed<number>({
    get: () => clamp(zoomModel.value.value, minZoom.value, maxZoom.value),
    set: v => setZoom(v, undefined, { reason: 'api', source: 'api' }),
  });

  const isPanning = shallowRef(false);
  const isZooming = shallowRef(false);

  const pxPerSecond = computed(() => Math.max(zoom.value, 1e-6));
  const visibleStart = computed(() => offset.value);
  const visibleEnd = computed(() => offset.value + width.value / pxPerSecond.value);

  const tickKind = computed<TickKind>(() => modeToTickKind(mode.value));
  const tickOptions = computed(() => ({
    fps: fps.value,
    dropFrame: dropFrame.value,
    targetDensity: targetDensity.value,
    format: tickFormatFor(mode.value, fps.value),
  }));

  const {
    ticks,
    majorTicks,
    minorTicks,
    scale,
    invert,
  } = useScale({
    domain: () => [visibleStart.value, visibleEnd.value] as const,
    range: () => [0, width.value] as const,
    rtl: () => isRtl.value,
    tickKind: () => tickKind.value,
    tickOptions: () => tickOptions.value,
  });

  function formatTime(seconds: number): string {
    return formatTimeForMode(seconds, mode.value, fps.value, dropFrame.value);
  }

  function clampOffset(next: number): number {
    if (duration.value <= 0)
      return Math.max(0, next);
    const windowSpan = width.value / pxPerSecond.value;
    const maxOffset = Math.max(0, duration.value - windowSpan);
    if (windowSpan >= duration.value)
      return 0;
    return clamp(next, 0, maxOffset);
  }

  function setOffset(
    next: number,
    details: ChangeInit<TimeRulerChangeReason> = { reason: 'pan', source: 'user' },
  ): boolean {
    const clamped = clampOffset(next);
    return offsetModel.set(clamped, details);
  }

  function setZoom(
    next: number,
    anchorSeconds?: number,
    details: ChangeInit<TimeRulerChangeReason> = { reason: 'zoom', source: 'user' },
  ): boolean {
    const clamped = clamp(next, minZoom.value, maxZoom.value);
    if (clamped === zoom.value)
      return false;
    if (anchorSeconds !== undefined && width.value > 0) {
      const px = scale(anchorSeconds);
      const newOffset = isRtl.value
        ? anchorSeconds - (width.value - px) / clamped
        : anchorSeconds - px / clamped;
      const changed = zoomModel.set(clamped, details);
      if (changed)
        setOffset(newOffset, details);
      return changed;
    }
    return zoomModel.set(clamped, details);
  }

  const minorInterval = computed(() => {
    const t = minorTicks.value;
    if (t.length >= 2)
      return Math.abs(t[1]!.value - t[0]!.value);
    const all = ticks.value;
    if (all.length >= 2)
      return Math.abs(all[1]!.value - all[0]!.value);
    return 1 / pxPerSecond.value;
  });

  const majorInterval = computed(() => {
    const t = majorTicks.value;
    if (t.length >= 2)
      return Math.abs(t[1]!.value - t[0]!.value);
    return minorInterval.value * 5;
  });

  function emitRangeChange(): void {
    options.onRangeChange?.([visibleStart.value, visibleEnd.value]);
  }

  function commitPan(): void {
    if (!isPanning.value)
      return;
    isPanning.value = false;
    options.onPanCommit?.(offset.value);
    emitRangeChange();
  }

  function commitZoom(): void {
    if (!isZooming.value)
      return;
    isZooming.value = false;
    options.onZoomCommit?.(zoom.value);
    emitRangeChange();
  }

  function reset(): void {
    offsetModel.set(seedOffset, { reason: 'reset', source: 'api' });
    zoomModel.set(seedZoom, { reason: 'reset', source: 'api' });
  }

  function onKeydown(event: KeyboardEvent): void {
    if (disabled.value || !focusable.value)
      return;
    const { key, shiftKey } = event;
    const altZoom = event.ctrlKey || event.metaKey;
    const dirSign = isRtl.value ? -1 : 1;

    switch (key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        event.preventDefault();
        const forward = key === 'ArrowRight' ? 1 : -1;
        if (altZoom) {
          isZooming.value = true;
          const factor = forward === 1 ? 1.2 : 1 / 1.2;
          const centre = invert(width.value / 2);
          setZoom(zoom.value * factor, centre, { reason: 'keyboard', source: 'user', event });
          commitZoom();
        }
        else {
          isPanning.value = true;
          const step = shiftKey ? majorInterval.value : minorInterval.value;
          setOffset(offset.value + forward * dirSign * step, { reason: 'keyboard', source: 'user', event });
          commitPan();
        }
        break;
      }
      case '+':
      case '=': {
        event.preventDefault();
        isZooming.value = true;
        const centre = invert(width.value / 2);
        setZoom(zoom.value * 1.2, centre, { reason: 'keyboard', source: 'user', event });
        commitZoom();
        break;
      }
      case '-':
      case '_': {
        event.preventDefault();
        isZooming.value = true;
        const centre = invert(width.value / 2);
        setZoom(zoom.value / 1.2, centre, { reason: 'keyboard', source: 'user', event });
        commitZoom();
        break;
      }
      default:
        break;
    }
  }

  function onWheel(event: WheelEvent): void {
    if (disabled.value || !wheel.value)
      return;
    event.preventDefault();
    if (event.ctrlKey || event.metaKey) {
      isZooming.value = true;
      const el = element.el.value;
      const rect = el?.getBoundingClientRect();
      const localX = rect ? event.clientX - rect.left : width.value / 2;
      const anchor = invert(isRtl.value ? width.value - localX : localX);
      const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
      setZoom(zoom.value * factor, anchor, { reason: 'wheel', source: 'user', event });
      commitZoom();
    }
    else {
      isPanning.value = true;
      const deltaPx = event.deltaX !== 0 ? event.deltaX : event.deltaY;
      const dirSign = isRtl.value ? -1 : 1;
      setOffset(offset.value + (deltaPx / pxPerSecond.value) * dirSign, { reason: 'wheel', source: 'user', event });
      commitPan();
    }
  }

  let dragStartOffset = 0;

  usePointerDrag(() => (draggable.value && !disabled.value ? element.el.value : null), {
    axis: 'x',
    disabled: () => disabled.value || !draggable.value,
    onStart: () => {
      dragStartOffset = offset.value;
      isPanning.value = true;
    },
    onMove: (state, event) => {
      const dirSign = isRtl.value ? 1 : -1;
      setOffset(
        dragStartOffset + (state.total.x / pxPerSecond.value) * dirSign,
        { reason: 'pan', source: 'user', event },
      );
    },
    onEnd: () => {
      commitPan();
    },
  });

  watch([width, pxPerSecond, duration], () => {
    const clamped = clampOffset(offset.value);
    if (clamped !== offset.value)
      offsetModel.set(clamped, { reason: 'bounds', source: 'api' });
  });

  const root = definePart(() => {
    const isLabelled = toValue(options.labelled) === true;
    return {
      role: 'group' as const,
      'aria-label': isLabelled ? undefined : 'Time ruler',
      'aria-disabled': disabled.value || undefined,
      'data-time-ruler-root': '',
      'data-disabled': disabled.value ? '' : undefined,
      'data-orientation': 'horizontal',
      'data-panning': isPanning.value ? '' : undefined,
      'data-zooming': isZooming.value ? '' : undefined,
      dir: direction.value,
      tabindex: focusable.value && !disabled.value ? 0 : undefined,
      onKeydown,
      onWheel,
    };
  }, element.setRef);

  if (options.agent !== false) {
    useAgentDescriptor({
      kind: 'time-ruler',
      element: () => element.el.value,
      disabled: () => disabled.value,
      state: () => ({
        offset: Math.round(offset.value * 1000) / 1000,
        zoom: Math.round(zoom.value * 100) / 100,
        duration: duration.value,
        fps: fps.value,
        mode: mode.value,
      }),
      actions: {
        setOffset: (sec: number) => {
          if (disabled.value)
            return false;
          const changed = setOffset(Number(sec), { reason: 'api', source: 'agent' });
          if (changed) {
            options.onPanCommit?.(offset.value);
            emitRangeChange();
          }
          return changed;
        },
        setZoom: (pxPerSec: number) => {
          if (disabled.value)
            return false;
          const changed = setZoom(Number(pxPerSec), undefined, { reason: 'api', source: 'agent' });
          if (changed) {
            options.onZoomCommit?.(zoom.value);
            emitRangeChange();
          }
          return changed;
        },
        reset: () => {
          if (!disabled.value)
            reset();
        },
      },
    });
  }

  return {
    ticks,
    majorTicks,
    minorTicks,
    scale,
    invert,
    offset,
    zoom,
    duration,
    fps,
    mode,
    direction,
    dir: direction,
    formatTime,
    isPanning: readonly(isPanning),
    isZooming: readonly(isZooming),
    disabled,
    element: element.el,
    setOffset: (next: number) => setOffset(next, { reason: 'api', source: 'api' }),
    setZoom: (next: number, anchor?: number) => setZoom(next, anchor, { reason: 'api', source: 'api' }),
    reset,
    parts: { root },
  };
}

export type UseTimeRulerReturn = ReturnType<typeof useTimeRuler>;

export interface UseTimeRulerTickOptions {
  tick: MaybeRefOrGetter<Tick>;
}

export function useTimeRulerTick(options: UseTimeRulerTickOptions) {
  const element = useElement<HTMLElement>();
  const currentTick = computed<Tick>(() => toValue(options.tick));

  const tickPart = definePart(() => {
    const t = currentTick.value;
    return {
      'aria-hidden': 'true' as const,
      'data-time-ruler-tick': '',
      'data-major': t.major ? '' : undefined,
      'data-value': t.value,
      style: {
        position: 'absolute' as const,
        left: `${t.px}px`,
      },
    };
  }, element.setRef);

  return {
    tick: currentTick,
    element: element.el,
    parts: { tick: tickPart },
  };
}

export interface UseTimeRulerLabelOptions {
  tick: MaybeRefOrGetter<Tick>;
}

export function useTimeRulerLabel(options: UseTimeRulerLabelOptions) {
  const element = useElement<HTMLElement>();
  const currentTick = computed<Tick>(() => toValue(options.tick));

  const label = definePart(() => {
    const t = currentTick.value;
    return {
      'aria-hidden': 'true' as const,
      'data-time-ruler-label': '',
      'data-value': t.value,
      style: {
        position: 'absolute' as const,
        left: `${t.px}px`,
      },
    };
  }, element.setRef);

  return {
    tick: currentTick,
    element: element.el,
    parts: { label },
  };
}

export interface UseTimeRulerCursorOptions {
  ruler: Pick<UseTimeRulerReturn, 'scale'>;
  time: MaybeRefOrGetter<number>;
}

export function useTimeRulerCursor(options: UseTimeRulerCursorOptions) {
  const { ruler } = options;
  const element = useElement<HTMLElement>();

  const currentTime = computed<number>(() => toValue(options.time));
  const px = computed<number>(() => ruler.scale(currentTime.value));

  const cursor = definePart(() => ({
    role: 'presentation' as const,
    'aria-hidden': 'true' as const,
    'data-time-ruler-cursor': '',
    'data-time': currentTime.value,
    style: {
      position: 'absolute' as const,
      left: `${px.value}px`,
    },
  }), element.setRef);

  return {
    time: currentTime,
    px,
    element: element.el,
    parts: { cursor },
  };
}

export interface TimeRulerSummaryView {
  start: number;
  end: number;
  secondsPerTick: number;
  zoom: number;
  fps: number;
  mode: string;
  formatTime: (seconds: number) => string;
}

export interface UseTimeRulerScreenReaderSummaryOptions {
  ruler: Pick<
    UseTimeRulerReturn,
    'ticks' | 'offset' | 'zoom' | 'fps' | 'mode' | 'formatTime'
  >;
  settleDelay?: MaybeRefOrGetter<number | undefined>;
  formatMessage?: MaybeRefOrGetter<((view: TimeRulerSummaryView) => string) | undefined>;
}

function defaultSummaryMessage(view: TimeRulerSummaryView): string {
  const range = `Showing ${view.formatTime(view.start)} to ${view.formatTime(view.end)}`;
  const grain = view.secondsPerTick > 0
    ? `, ${view.secondsPerTick.toFixed(view.secondsPerTick < 1 ? 2 : 0)} seconds per tick`
    : '';
  const rate = view.mode === 'seconds' ? '' : `, ${view.fps} frames per second`;
  return `${range}${grain}${rate}.`;
}

export function useTimeRulerScreenReaderSummary(options: UseTimeRulerScreenReaderSummaryOptions) {
  const { ruler } = options;
  const element = useElement<HTMLElement>();
  const message = shallowRef('');

  const secondsPerTick = computed(() => {
    const t = ruler.ticks.value;
    if (t.length >= 2)
      return Math.abs(t[1]!.value - t[0]!.value);
    return 0;
  });

  function announce(): void {
    const start = ruler.offset.value;
    const t = ruler.ticks.value;
    const end = t.length > 0 ? Math.max(start, t[t.length - 1]!.value) : start;
    const view: TimeRulerSummaryView = {
      start,
      end,
      secondsPerTick: secondsPerTick.value,
      zoom: ruler.zoom.value,
      fps: ruler.fps.value,
      mode: ruler.mode.value,
      formatTime: ruler.formatTime,
    };
    const fmt = toValue(options.formatMessage) ?? defaultSummaryMessage;
    message.value = fmt(view);
  }

  let timer: ReturnType<typeof setTimeout> | null = null;
  watch(
    () => [ruler.offset.value, ruler.zoom.value, ruler.mode.value, ruler.fps.value] as const,
    () => {
      if (timer !== null)
        clearTimeout(timer);
      const delay = toValue(options.settleDelay) ?? 400;
      timer = setTimeout(() => {
        timer = null;
        announce();
      }, delay);
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    if (timer !== null)
      clearTimeout(timer);
  });

  const summary = definePart(() => ({
    role: 'status' as const,
    'aria-live': 'polite' as const,
    'aria-atomic': 'true' as const,
    style: VISUALLY_HIDDEN_STYLE,
  }), element.setRef);

  return {
    message: readonly(message),
    element: element.el,
    parts: { summary },
  };
}

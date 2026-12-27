<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Tick } from '../../../internal/scale';
import type { TimeRulerDirection, TimeRulerMode } from '../composables/utils';

/**
 * Headless zoomable horizontal time axis over `duration` seconds.
 */
export interface TimeRulerRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled left-edge time in seconds (`v-model:offset`). */
  offset?: number;
  /** Uncontrolled initial offset in seconds. @default 0 */
  defaultOffset?: number;
  /** Controlled zoom in pixels-per-second (`v-model:zoom`). */
  zoom?: number;
  /** Uncontrolled initial zoom in pixels-per-second. @default 100 */
  defaultZoom?: number;
  /** Total content duration in seconds. @default 0 */
  duration?: number;
  /** Frame rate used by `'timecode'` / `'frames'` modes. @default 30 */
  fps?: number;
  /** How tick labels are rendered. @default 'seconds' */
  mode?: TimeRulerMode;
  /** Use drop-frame timecode labels. @default false */
  dropFrame?: boolean;
  /** Minimum zoom in pixels-per-second. @default 1 */
  minZoom?: number;
  /** Maximum zoom in pixels-per-second. @default 4000 */
  maxZoom?: number;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: TimeRulerDirection;
  /** Target pixel spacing between adjacent ticks. @default 80 */
  targetDensity?: number;
  /** Make the ruler focusable and enable keyboard layer. @default false */
  focusable?: boolean;
  /** Enable wheel panning and `ctrl`/`cmd`+wheel zoom. @default false */
  wheel?: boolean;
  /** Enable horizontal drag-to-pan. @default false */
  draggable?: boolean;
  /** Register an agent bridge descriptor. @default true */
  agent?: boolean;
}

export interface TimeRulerRootEmits {
  'update:offset': [offset: number];
  'update:zoom': [zoom: number];
  panCommit: [offset: number];
  zoomCommit: [zoom: number];
  rangeChange: [range: [number, number]];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideTimeRulerContext } from '../composables/context';
import { useTimeRuler } from '../composables/useTimeRuler';

const props = withDefaults(defineProps<TimeRulerRootProps>(), {
  as: 'div',
  offset: undefined,
  defaultOffset: undefined,
  zoom: undefined,
  defaultZoom: undefined,
  duration: undefined,
  fps: undefined,
  mode: undefined,
  dropFrame: undefined,
  minZoom: undefined,
  maxZoom: undefined,
  disabled: undefined,
  dir: undefined,
  targetDensity: undefined,
  focusable: undefined,
  wheel: undefined,
  draggable: undefined,
  agent: undefined,
});

const emit = defineEmits<TimeRulerRootEmits>();
const attrs = useAttrs();

const api = useTimeRuler({
  offset: () => props.offset,
  defaultOffset: () => props.defaultOffset,
  zoom: () => props.zoom,
  defaultZoom: () => props.defaultZoom,
  duration: () => props.duration,
  fps: () => props.fps,
  mode: () => props.mode,
  dropFrame: () => props.dropFrame,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  disabled: () => props.disabled,
  dir: () => props.dir,
  targetDensity: () => props.targetDensity,
  focusable: () => props.focusable,
  wheel: () => props.wheel,
  draggable: () => props.draggable,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  agent: props.agent,
  onOffsetChange: val => emit('update:offset', val),
  onZoomChange: val => emit('update:zoom', val),
  onPanCommit: val => emit('panCommit', val),
  onZoomCommit: val => emit('zoomCommit', val),
  onRangeChange: range => emit('rangeChange', range),
});

provideTimeRulerContext(api);

defineExpose({
  element: api.element,
  ticks: api.ticks,
  majorTicks: api.majorTicks,
  minorTicks: api.minorTicks,
  scale: api.scale,
  invert: api.invert,
  formatTime: api.formatTime,
  offset: api.offset,
  zoom: api.zoom,
});

const { ticks, majorTicks, minorTicks, scale, formatTime, parts: { root } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    ticks: Tick[];
    majorTicks: Tick[];
    minorTicks: Tick[];
    scale: (seconds: number) => number;
    formatTime: (seconds: number) => string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  WaveformDirection,
  WaveformMode,
  WaveformPeaksRange,
  WaveformRegionData,
  WaveformTimeFormatter,
} from '../composables/utils';

/**
 * Headless audio waveform with ratio-resampled bars/path, scrub cursor, and trimmable regions.
 */
export interface WaveformRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Per-sample amplitudes. @default [] */
  peaks?: number[] | Float32Array;
  /** Amplitude convention (`'-1..1'` or `'0..1'`). @default '-1..1' */
  peaksRange?: WaveformPeaksRange;
  /** Total media duration in seconds. @default 0 */
  duration?: number;
  /** Controlled playback position in seconds (`v-model:current-time`). */
  currentTime?: number;
  /** Uncontrolled initial playback position in seconds. @default 0 */
  defaultCurrentTime?: number;
  /** Controlled regions (`v-model:regions`). */
  regions?: WaveformRegionData[];
  /** Uncontrolled initial regions. @default [] */
  defaultRegions?: WaveformRegionData[];
  /** Left edge of visible window in seconds. @default 0 */
  offset?: number;
  /** Horizontal zoom in pixels-per-second (`0` = fit). @default 0 */
  zoom?: number;
  /** Bar thickness in pixels. @default 2 */
  barWidth?: number;
  /** Gap between bars in pixels. @default 1 */
  barGap?: number;
  /** Body render strategy. @default 'bars' */
  mode?: WaveformMode;
  /** Press-drag marquees out a new region instead of scrubbing. @default false */
  createRegionOnDrag?: boolean;
  /** Keyboard step in seconds (`0` = 1 pixel of time). @default 0 */
  step?: number;
  /** Large keyboard step (`Shift+Arrow`) in seconds. */
  largeStep?: number;
  /** Default formatter for cursor `aria-valuetext`. */
  timeFormatter?: WaveformTimeFormatter;
  /** Async peaks loading flag. @default false */
  loading?: boolean;
  /** Disable all interaction. @default false */
  disabled?: boolean;
  /** Writing direction (`ConfigProvider` fallback, else `'ltr'`). */
  dir?: WaveformDirection;
}

export interface WaveformRootEmits {
  'update:currentTime': [time: number];
  'update:regions': [regions: WaveformRegionData[]];
  seekCommit: [time: number];
  regionCreate: [region: WaveformRegionData];
  regionUpdate: [region: WaveformRegionData];
  regionRemove: [id: string];
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideWaveformContext } from '../composables/context';
import { useWaveform } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformRootProps>(), {
  as: 'div',
  peaks: undefined,
  peaksRange: undefined,
  duration: undefined,
  currentTime: undefined,
  defaultCurrentTime: undefined,
  regions: undefined,
  defaultRegions: undefined,
  offset: undefined,
  zoom: undefined,
  barWidth: undefined,
  barGap: undefined,
  mode: undefined,
  createRegionOnDrag: undefined,
  step: undefined,
  largeStep: undefined,
  timeFormatter: undefined,
  loading: undefined,
  disabled: undefined,
  dir: undefined,
});

const emit = defineEmits<WaveformRootEmits>();
const attrs = useAttrs();

const api = useWaveform({
  peaks: () => props.peaks,
  peaksRange: () => props.peaksRange,
  duration: () => props.duration,
  currentTime: () => props.currentTime,
  defaultCurrentTime: () => props.defaultCurrentTime,
  regions: () => props.regions,
  defaultRegions: () => props.defaultRegions,
  offset: () => props.offset,
  zoom: () => props.zoom,
  barWidth: () => props.barWidth,
  barGap: () => props.barGap,
  mode: () => props.mode,
  createRegionOnDrag: () => props.createRegionOnDrag,
  step: () => props.step,
  largeStep: () => props.largeStep,
  timeFormatter: () => props.timeFormatter,
  loading: () => props.loading,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  onTimeChange: val => emit('update:currentTime', val),
  onRegionsChange: val => emit('update:regions', val),
  onSeekCommit: val => emit('seekCommit', val),
  onRegionCreate: r => emit('regionCreate', r),
  onRegionUpdate: r => emit('regionUpdate', r),
  onRegionRemove: id => emit('regionRemove', id),
});

provideWaveformContext(api);

defineExpose({
  element: api.element,
  currentTime: api.currentTime,
  regions: api.regions,
  seek: api.seek,
  addRegion: api.addRegion,
  updateRegion: api.updateRegion,
  removeRegion: api.removeRegion,
});

const {
  currentTime: activeTime,
  regions: regionList,
  duration: currentDuration,
  isEmpty,
  loading: isLoading,
  width,
  preview,
  windowSpan,
  parts: { root },
} = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    currentTime: number;
    regions: WaveformRegionData[];
    duration: number;
    isEmpty: boolean;
    loading: boolean;
    width: number;
    preview: { active: boolean; start: number; end: number };
    windowSpan: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :current-time="activeTime"
      :regions="regionList"
      :duration="currentDuration"
      :is-empty="isEmpty"
      :loading="isLoading"
      :width="width"
      :preview="preview"
      :window-span="windowSpan"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :current-time="activeTime"
      :regions="regionList"
      :duration="currentDuration"
      :is-empty="isEmpty"
      :loading="isLoading"
      :width="width"
      :preview="preview"
      :window-span="windowSpan"
    />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :current-time="activeTime"
      :regions="regionList"
      :duration="currentDuration"
      :is-empty="isEmpty"
      :loading="isLoading"
      :width="width"
      :preview="preview"
      :window-span="windowSpan"
    />
  </component>
</template>

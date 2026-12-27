<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { WaveformTimeFormatter } from '../composables/utils';

/**
 * Focusable playback cursor (`role="slider"`) over `[0, duration]`.
 */
export interface WaveformCursorProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Override `aria-valuetext` formatter for this cursor. */
  timeFormatter?: WaveformTimeFormatter;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext } from '../composables/context';
import { useWaveformCursor } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformCursorProps>(), {
  as: 'div',
  timeFormatter: undefined,
});

const attrs = useAttrs();
const waveform = injectWaveformContext();
const api = useWaveformCursor({
  waveform,
  timeFormatter: () => props.timeFormatter,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined,
});

defineExpose({ element: api.element });

const { time, offsetPx, parts: { cursor } } = api;

defineSlots<{
  default?: (props: { props: typeof cursor.value; time: number; offset: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="cursor">
    <slot :props="cursor" :time="time" :offset="offsetPx" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="cursor" :ref="cursor.ref">
    <slot :props="cursor" :time="time" :offset="offsetPx" />
  </div>
  <component :is="as" v-else v-bind="cursor" :ref="cursor.ref">
    <slot :props="cursor" :time="time" :offset="offsetPx" />
  </component>
</template>

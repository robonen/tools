<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Presentational smoothed SVG `<path>` silhouette of a `WaveformRoot`.
 */
export interface WaveformPathProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Number of points sampled across the body. @default 256 */
  samples?: number;
  /** Catmull-Rom tension (`0` = uniform). @default 0 */
  tension?: number;
  /** Mirror top/bottom for a filled silhouette. @default true */
  filled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext } from '../composables/context';
import { useWaveformPath } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformPathProps>(), {
  as: 'svg',
  samples: undefined,
  tension: undefined,
  filled: undefined,
});

const waveform = injectWaveformContext();
const api = useWaveformPath({
  waveform,
  samples: () => props.samples,
  tension: () => props.tension,
  filled: () => props.filled,
  svgElement: () => props.as === 'svg',
});

defineExpose({ element: api.element });

const { d, parts: { path } } = api;

defineSlots<{
  default?: (props: { props: typeof path.value; d: string }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="path">
    <slot :props="path" :d="d" />
  </TemplateMerge>
  <svg v-else-if="as === 'svg'" v-bind="path" :ref="path.ref">
    <slot :props="path" :d="d">
      <path :d="d" />
    </slot>
  </svg>
  <component :is="as" v-else v-bind="path" :ref="path.ref">
    <slot :props="path" :d="d">
      <path :d="d" />
    </slot>
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { HistogramBarChannel } from '../composables/utils';

/**
 * Renders the per-channel bars of the enclosing `HistogramRoot` as a dense,
 * `aria-hidden="true"` visual.
 */
export interface HistogramBarsProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Draw a single channel. Omit to draw every channel the root requests. */
  channel?: HistogramBarChannel;
}
</script>

<script setup lang="ts">
import type { HistogramBarSeriesRow } from '../composables/useHistogram';
import { TemplateMerge } from '../../../core/parts';
import { injectHistogramContext } from '../composables/context';
import { useHistogramBars } from '../composables/useHistogram';

const props = withDefaults(defineProps<HistogramBarsProps>(), {
  as: 'div',
  channel: undefined,
});

const histogram = injectHistogramContext();
const api = useHistogramBars({
  histogram,
  channel: () => props.channel,
});

defineExpose({
  element: api.element,
  series: api.series,
});

const { series, parts: { bars } } = api;

defineSlots<{
  default?: (props: {
    props: typeof bars.value;
    channel: HistogramBarChannel;
    color: string;
    heights: number[];
    series: HistogramBarSeriesRow[];
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="bars">
    <slot
      :props="bars"
      :channel="series[0]?.channel ?? 'l'"
      :color="series[0]?.color ?? '#888888'"
      :heights="series[0]?.heights ?? []"
      :series="series"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="bars" :ref="bars.ref">
    <template v-for="row in series" :key="row.channel">
      <slot
        :props="bars"
        :channel="row.channel"
        :color="row.color"
        :heights="row.heights"
        :series="series"
      >
        <div :data-channel="row.channel" :style="row.varStyle">
          <div
            v-for="(barStyle, i) in row.barStyles"
            :key="i"
            :data-bar="i"
            :style="barStyle"
          />
        </div>
      </slot>
    </template>
  </div>
  <component :is="as" v-else v-bind="bars" :ref="bars.ref">
    <template v-for="row in series" :key="row.channel">
      <slot
        :props="bars"
        :channel="row.channel"
        :color="row.color"
        :heights="row.heights"
        :series="series"
      >
        <div :data-channel="row.channel" :style="row.varStyle">
          <div
            v-for="(barStyle, i) in row.barStyles"
            :key="i"
            :data-bar="i"
            :style="barStyle"
          />
        </div>
      </slot>
    </template>
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { WaveformBar } from '../composables/utils';

/**
 * Presentational resampled bar layer of a `WaveformRoot`.
 */
export interface WaveformBarsProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext } from '../composables/context';
import { useWaveformBars } from '../composables/useWaveform';

withDefaults(defineProps<WaveformBarsProps>(), {
  as: 'div',
});

const waveform = injectWaveformContext();
const api = useWaveformBars({ waveform });

defineExpose({ element: api.element });

const { bars: barItems, barStyle, parts: { bars } } = api;

defineSlots<{
  default?: (props: { props: typeof bars.value; bars: WaveformBar[] }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="bars">
    <slot :props="bars" :bars="barItems" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="bars" :ref="bars.ref">
    <slot :props="bars" :bars="barItems">
      <span
        v-for="(bar, i) in barItems"
        :key="i"
        data-waveform-bar=""
        :style="barStyle(bar)"
      />
    </slot>
  </div>
  <component :is="as" v-else v-bind="bars" :ref="bars.ref">
    <slot :props="bars" :bars="barItems">
      <span
        v-for="(bar, i) in barItems"
        :key="i"
        data-waveform-bar=""
        :style="barStyle(bar)"
      />
    </slot>
  </component>
</template>

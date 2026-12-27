<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type {
  HistogramBarChannel,
  HistogramChannel,
  HistogramData,
  HistogramScaleType,
} from '../composables/utils';

/**
 * A headless, accessible per-channel image histogram. Normalises each channel
 * against its own peak under `scaleType` (`'linear'` or `'log'`) and exposes
 * `role="img"` (or `role="group"` when `group` is set).
 */
export interface HistogramRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Bin counts (`number[]` or per-channel record). @default [] */
  data?: HistogramData;
  /** Primary channel (`'l'`/`'r'`/`'g'`/`'b'`/`'rgb'`). @default 'l' */
  channel?: HistogramChannel;
  /** Requested bin count. @default 256 */
  bins?: number;
  /** Bar-height mapping (`'linear'` or `'log'`). @default 'linear' */
  scaleType?: HistogramScaleType;
  /** Disable / dim the histogram. @default false */
  disabled?: boolean;
  /** Use `role="group"` instead of `role="img"`. @default false */
  group?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideHistogramContext } from '../composables/context';
import { useHistogram } from '../composables/useHistogram';

const props = withDefaults(defineProps<HistogramRootProps>(), {
  as: 'div',
  data: undefined,
  channel: undefined,
  bins: undefined,
  scaleType: undefined,
  disabled: undefined,
  group: undefined,
});

const api = useHistogram({
  data: () => props.data,
  channel: () => props.channel,
  bins: () => props.bins,
  scaleType: () => props.scaleType,
  disabled: () => props.disabled,
  group: () => props.group,
});

provideHistogramContext(api);

defineExpose({
  element: api.element,
  hasData: api.hasData,
  bars: api.bars,
});

const { hasData, bars, parts: { root } } = api;

defineSlots<{
  default?: (props: {
    props: typeof root.value;
    bars: (channel: HistogramBarChannel) => number[];
    hasData: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :bars="bars" :has-data="hasData" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :bars="bars" :has-data="hasData" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :bars="bars" :has-data="hasData" />
  </component>
</template>

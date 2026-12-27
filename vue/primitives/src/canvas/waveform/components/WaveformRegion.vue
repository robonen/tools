<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { WaveformRegionData } from '../composables/utils';

/**
 * Draggable, focusable audio selection region (`role="group"`) hosting trim handles.
 */
export interface WaveformRegionProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The id of the region this part renders. */
  regionId: string;
  /** Whether the region body can be dragged horizontally. @default true */
  draggable?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext, provideWaveformRegionContext } from '../composables/context';
import { useWaveformRegion } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformRegionProps>(), {
  as: 'div',
  draggable: undefined,
});

const waveform = injectWaveformContext();
const api = useWaveformRegion({
  waveform,
  regionId: () => props.regionId,
  draggable: () => props.draggable,
});

provideWaveformRegionContext(api.regionContext);

defineExpose({ element: api.element });

const { region: currentRegion, start, end, selected, parts: { region } } = api;

defineSlots<{
  default?: (props: {
    props: typeof region.value;
    region: WaveformRegionData | undefined;
    start: number;
    end: number;
    selected: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="region">
    <slot
      :props="region"
      :region="currentRegion"
      :start="start"
      :end="end"
      :selected="selected"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="region" :ref="region.ref">
    <slot
      :props="region"
      :region="currentRegion"
      :start="start"
      :end="end"
      :selected="selected"
    />
  </div>
  <component :is="as" v-else v-bind="region" :ref="region.ref">
    <slot
      :props="region"
      :region="currentRegion"
      :start="start"
      :end="end"
      :selected="selected"
    />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Transient marquee shown while a new region is being dragged (`createRegionOnDrag`).
 */
export interface WaveformSelectionPreviewProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext } from '../composables/context';
import { useWaveformSelectionPreview } from '../composables/useWaveform';

withDefaults(defineProps<WaveformSelectionPreviewProps>(), {
  as: 'div',
});

const waveform = injectWaveformContext();
const api = useWaveformSelectionPreview({ waveform });

defineExpose({ element: api.element });

const { active, geometry, parts: { preview } } = api;

defineSlots<{
  default?: (props: {
    props: typeof preview.value;
    left: number;
    width: number;
    start: number;
    end: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="active && as === 'template'" :part="preview">
    <slot
      :props="preview"
      :left="geometry.left"
      :width="geometry.width"
      :start="geometry.start"
      :end="geometry.end"
    />
  </TemplateMerge>
  <div v-else-if="active && as === 'div'" v-bind="preview" :ref="preview.ref">
    <slot
      :props="preview"
      :left="geometry.left"
      :width="geometry.width"
      :start="geometry.start"
      :end="geometry.end"
    />
  </div>
  <component :is="as" v-else-if="active" v-bind="preview" :ref="preview.ref">
    <slot
      :props="preview"
      :left="geometry.left"
      :width="geometry.width"
      :start="geometry.start"
      :end="geometry.end"
    />
  </component>
</template>

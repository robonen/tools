<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Clipped ("after") layer drawn on top of `CompareSliderBefore` via `clip-path: inset(...)`.
 */
export interface CompareSliderAfterProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCompareSliderContext } from '../composables/context';
import { useCompareSliderAfter } from '../composables/useCompareSlider';

withDefaults(defineProps<CompareSliderAfterProps>(), {
  as: 'div',
});

const slider = injectCompareSliderContext();
const api = useCompareSliderAfter({ slider });

defineExpose({ element: api.element, clipPath: api.clipPath });

const { position, parts: { after } } = api;

defineSlots<{
  default?: (props: { props: typeof after.value; position: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="after">
    <slot :props="after" :position="position" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="after" :ref="after.ref">
    <slot :props="after" :position="position" />
  </div>
  <component :is="as" v-else v-bind="after" :ref="after.ref">
    <slot :props="after" :position="position" />
  </component>
</template>

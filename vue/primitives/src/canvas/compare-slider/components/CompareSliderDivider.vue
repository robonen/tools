<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Decorative (`aria-hidden="true"`) seam line marking the split between before and after layers.
 */
export interface CompareSliderDividerProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCompareSliderContext } from '../composables/context';
import { useCompareSliderDivider } from '../composables/useCompareSlider';

withDefaults(defineProps<CompareSliderDividerProps>(), {
  as: 'span',
});

const slider = injectCompareSliderContext();
const api = useCompareSliderDivider({ slider });

defineExpose({ element: api.element });

const { position, parts: { divider } } = api;

defineSlots<{
  default?: (props: { props: typeof divider.value; position: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="divider">
    <slot :props="divider" :position="position" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="divider" :ref="divider.ref">
    <slot :props="divider" :position="position" />
  </span>
  <component :is="as" v-else v-bind="divider" :ref="divider.ref">
    <slot :props="divider" :position="position" />
  </component>
</template>

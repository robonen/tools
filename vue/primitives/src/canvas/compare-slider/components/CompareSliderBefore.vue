<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Unclipped base ("before") layer filling `CompareSliderRoot`.
 */
export interface CompareSliderBeforeProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCompareSliderContext } from '../composables/context';
import { useCompareSliderBefore } from '../composables/useCompareSlider';

withDefaults(defineProps<CompareSliderBeforeProps>(), {
  as: 'div',
});

const slider = injectCompareSliderContext();
const api = useCompareSliderBefore({ slider });

defineExpose({ element: api.element });

const { parts: { before } } = api;

defineSlots<{
  default?: (props: { props: typeof before.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="before">
    <slot :props="before" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="before" :ref="before.ref">
    <slot :props="before" />
  </div>
  <component :is="as" v-else v-bind="before" :ref="before.ref">
    <slot :props="before" />
  </component>
</template>

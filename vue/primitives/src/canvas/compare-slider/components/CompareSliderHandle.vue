<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CompareSliderValueText } from '../composables/useCompareSlider';

/**
 * Keyboard- and screen-reader-accessible `role="slider"` divider handle.
 */
export interface CompareSliderHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Optional `aria-valuetext` formatter overriding the root's `valueText`. */
  valueText?: CompareSliderValueText;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCompareSliderContext } from '../composables/context';
import { useCompareSliderHandle } from '../composables/useCompareSlider';

const props = withDefaults(defineProps<CompareSliderHandleProps>(), {
  as: 'span',
  valueText: undefined,
});

const attrs = useAttrs();
const slider = injectCompareSliderContext();
const api = useCompareSliderHandle({
  slider,
  valueText: () => props.valueText,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined && attrs['aria-valuetext'] !== null,
});

defineExpose({ element: api.element });

const { position, parts: { handle } } = api;

defineSlots<{
  default?: (props: { props: typeof handle.value; position: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" :position="position" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :position="position" />
  </span>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :position="position" />
  </component>
</template>

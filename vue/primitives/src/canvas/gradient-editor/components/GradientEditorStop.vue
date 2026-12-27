<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { GradientStop } from '../composables/utils';

/**
 * Single draggable color stop (`role="slider"`).
 */
export interface GradientEditorStopProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The id of the stop this thumb represents. */
  stopId: string;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectGradientEditorContext } from '../composables/context';
import { useGradientEditorStop } from '../composables/useGradientEditor';

const props = withDefaults(defineProps<GradientEditorStopProps>(), {
  as: 'span',
});

const attrs = useAttrs();
const editor = injectGradientEditorContext();
const api = useGradientEditorStop({
  editor,
  stopId: () => props.stopId,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined,
});

defineExpose({ element: api.element });

const { stop: currentStop, index, selected, percent, color, parts: { stop } } = api;

defineSlots<{
  default?: (props: {
    props: typeof stop.value;
    stop: GradientStop | null;
    index: number;
    selected: boolean;
    percent: number;
    color: string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="stop">
    <slot
      :props="stop"
      :stop="currentStop"
      :index="index"
      :selected="selected"
      :percent="percent"
      :color="color"
    />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="stop" :ref="stop.ref">
    <slot
      :props="stop"
      :stop="currentStop"
      :index="index"
      :selected="selected"
      :percent="percent"
      :color="color"
    />
  </span>
  <component :is="as" v-else v-bind="stop" :ref="stop.ref">
    <slot
      :props="stop"
      :stop="currentStop"
      :index="index"
      :selected="selected"
      :percent="percent"
      :color="color"
    />
  </component>
</template>

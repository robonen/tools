<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { GradientStop } from '../composables/utils';

/**
 * Interactive gradient bar that adds a color stop on click or `Enter`/`Space`.
 */
export interface GradientEditorTrackProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectGradientEditorContext } from '../composables/context';
import { useGradientEditorTrack } from '../composables/useGradientEditor';

withDefaults(defineProps<GradientEditorTrackProps>(), {
  as: 'div',
});

const editor = injectGradientEditorContext();
const api = useGradientEditorTrack({ editor });

defineExpose({ element: api.element });

const { cssGradient, stops, parts: { track } } = api;

defineSlots<{
  default?: (props: {
    props: typeof track.value;
    cssGradient: string;
    stops: GradientStop[];
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="track">
    <slot :props="track" :css-gradient="cssGradient" :stops="stops" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="track" :ref="track.ref">
    <slot :props="track" :css-gradient="cssGradient" :stops="stops" />
  </div>
  <component :is="as" v-else v-bind="track" :ref="track.ref">
    <slot :props="track" :css-gradient="cssGradient" :stops="stops" />
  </component>
</template>

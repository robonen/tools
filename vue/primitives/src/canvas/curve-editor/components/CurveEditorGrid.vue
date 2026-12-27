<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Tick } from '../../../internal/scale';

/**
 * Decorative (`aria-hidden="true"`) SVG gridlines of a `CurveEditorRoot`.
 */
export interface CurveEditorGridProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCurveEditorContext } from '../composables/context';
import { useCurveEditorGrid } from '../composables/useCurveEditor';

withDefaults(defineProps<CurveEditorGridProps>(), {
  as: 'g',
});

const editor = injectCurveEditorContext();
const api = useCurveEditorGrid({ editor });

defineExpose({ element: api.element });

const { xTicks, yTicks, parts: { grid } } = api;

defineSlots<{
  default?: (props: { props: typeof grid.value; xTicks: Tick[]; yTicks: Tick[] }) => unknown;
  histogram?: (props: { xTicks: Tick[]; yTicks: Tick[] }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="grid">
    <slot :props="grid" :x-ticks="xTicks" :y-ticks="yTicks" />
  </TemplateMerge>
  <g v-else-if="as === 'g'" v-bind="grid" :ref="grid.ref">
    <slot :props="grid" :x-ticks="xTicks" :y-ticks="yTicks" />
    <slot name="histogram" :x-ticks="xTicks" :y-ticks="yTicks" />
  </g>
  <component :is="as" v-else v-bind="grid" :ref="grid.ref">
    <slot :props="grid" :x-ticks="xTicks" :y-ticks="yTicks" />
    <slot name="histogram" :x-ticks="xTicks" :y-ticks="yTicks" />
  </component>
</template>

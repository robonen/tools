<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Decorative (`aria-hidden="true"`) SVG `<path>` rendering `y = f(x)` across `domainX`.
 */
export interface CurveEditorCurveProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCurveEditorContext } from '../composables/context';
import { useCurveEditorCurve } from '../composables/useCurveEditor';

const props = withDefaults(defineProps<CurveEditorCurveProps>(), {
  as: 'path',
});

const editor = injectCurveEditorContext();
const api = useCurveEditorCurve({
  editor,
  pathElement: () => props.as === 'path',
});

defineExpose({ element: api.element });

const { pathD, parts: { curve } } = api;

defineSlots<{
  default?: (props: { props: typeof curve.value; d: string }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="curve">
    <slot :props="curve" :d="pathD" />
  </TemplateMerge>
  <path v-else-if="as === 'path'" v-bind="curve" :ref="curve.ref">
    <slot :props="curve" :d="pathD" />
  </path>
  <component :is="as" v-else v-bind="curve" :ref="curve.ref">
    <slot :props="curve" :d="pathD" />
  </component>
</template>

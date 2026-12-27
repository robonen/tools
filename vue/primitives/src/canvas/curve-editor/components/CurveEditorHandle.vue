<script lang="ts">
import type { Point } from '@robonen/stdlib';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CurveEditorAnchor, CurveEditorHandleSide } from '../composables/utils';

/**
 * Bezier tangent handle (`role="slider"`) rendered in `'bezier'` interpolation mode.
 */
export interface CurveEditorHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The anchor whose tangent this handle controls. */
  anchor: CurveEditorAnchor;
  /** Which tangent (`'in'` or `'out'`). */
  side: CurveEditorHandleSide;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCurveEditorContext } from '../composables/context';
import { useCurveEditorHandle } from '../composables/useCurveEditor';

const props = withDefaults(defineProps<CurveEditorHandleProps>(), {
  as: 'div',
});

const attrs = useAttrs();
const editor = injectCurveEditorContext();
const api = useCurveEditorHandle({
  editor,
  anchor: () => props.anchor,
  side: () => props.side,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { visible, handleOffset, tip, parts: { handle } } = api;

defineSlots<{
  default?: (props: {
    props: typeof handle.value;
    handle: Point;
    x: number;
    y: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="handle">
    <slot :props="handle" :handle="handleOffset" :x="tip.x" :y="tip.y" />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :handle="handleOffset" :x="tip.x" :y="tip.y" />
  </div>
  <component :is="as" v-else-if="visible" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :handle="handleOffset" :x="tip.x" :y="tip.y" />
  </component>
</template>

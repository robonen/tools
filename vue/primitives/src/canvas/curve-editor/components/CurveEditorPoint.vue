<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CurveEditorAnchor } from '../composables/utils';

/**
 * Focusable, 2D draggable anchor handle (`role="slider"`) of a `CurveEditorRoot`.
 */
export interface CurveEditorPointProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The anchor this point renders. */
  anchor: CurveEditorAnchor;
  /** Override the announced `aria-valuetext`. */
  valueText?: (x: number, y: number) => string;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCurveEditorContext } from '../composables/context';
import { useCurveEditorPoint } from '../composables/useCurveEditor';

const props = withDefaults(defineProps<CurveEditorPointProps>(), {
  as: 'div',
  valueText: undefined,
});

const attrs = useAttrs();
const editor = injectCurveEditorContext();
const api = useCurveEditorPoint({
  editor,
  anchor: () => props.anchor,
  valueText: () => props.valueText,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined,
});

defineExpose({ element: api.element });

const { anchor: currentAnchor, pxX, pxY, active, endpoint, parts: { point } } = api;

defineSlots<{
  default?: (props: {
    props: typeof point.value;
    anchor: CurveEditorAnchor;
    x: number;
    y: number;
    active: boolean;
    endpoint: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="point">
    <slot
      :props="point"
      :anchor="currentAnchor"
      :x="pxX"
      :y="pxY"
      :active="active"
      :endpoint="endpoint"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="point" :ref="point.ref">
    <slot
      :props="point"
      :anchor="currentAnchor"
      :x="pxX"
      :y="pxY"
      :active="active"
      :endpoint="endpoint"
    />
  </div>
  <component :is="as" v-else v-bind="point" :ref="point.ref">
    <slot
      :props="point"
      :anchor="currentAnchor"
      :x="pxX"
      :y="pxY"
      :active="active"
      :endpoint="endpoint"
    />
  </component>
</template>

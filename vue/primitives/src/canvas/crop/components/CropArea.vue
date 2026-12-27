<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CropRect } from '../composables/utils';

/**
 * Draggable, focusable `role="group"` crop selection body. Hidden when selection is empty.
 */
export interface CropAreaProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Accessible label for the crop region. @default 'Crop region' */
  label?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCropContext } from '../composables/context';
import { useCropArea } from '../composables/useCrop';

const props = withDefaults(defineProps<CropAreaProps>(), {
  as: 'div',
  label: undefined,
});

const crop = injectCropContext();
const api = useCropArea({
  crop,
  label: () => props.label,
});

defineExpose({ element: api.element });

const { rect, visible, parts: { area } } = api;

defineSlots<{
  default?: (props: { props: typeof area.value; rect: CropRect }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="area">
    <slot :props="area" :rect="rect!" />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="area" :ref="area.ref">
    <slot :props="area" :rect="rect!" />
  </div>
  <component :is="as" v-else-if="visible" v-bind="area" :ref="area.ref">
    <slot :props="area" :rect="rect!" />
  </component>
</template>

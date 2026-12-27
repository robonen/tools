<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CropHandlePosition } from '../composables/utils';

/**
 * One of the eight focusable resize handle buttons inside `CropArea`.
 */
export interface CropHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which of the eight handles this is. */
  position: CropHandlePosition;
  /** Accessible label override (defaults to `"Resize <position>"`). */
  label?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCropContext } from '../composables/context';
import { useCropHandle } from '../composables/useCrop';

const props = withDefaults(defineProps<CropHandleProps>(), {
  as: 'button',
  label: undefined,
});

const crop = injectCropContext();
const api = useCropHandle({
  crop,
  position: () => props.position,
  label: () => props.label,
  button: () => props.as === 'button',
});

defineExpose({ element: api.element });

const { parts: { handle } } = api;

defineSlots<{
  default?: (props: { props: typeof handle.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </button>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </component>
</template>

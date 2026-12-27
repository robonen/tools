<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { ScrimRect } from '../composables/useCrop';

export type { ScrimRect };

/**
 * Decorative (`aria-hidden="true"`) 4-rect scrim covering media outside the crop rectangle.
 */
export interface CropOverlayProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCropContext } from '../composables/context';
import { useCropOverlay } from '../composables/useCrop';

withDefaults(defineProps<CropOverlayProps>(), {
  as: 'div',
});

const crop = injectCropContext();
const api = useCropOverlay({ crop });

defineExpose({ element: api.element });

const { visible, rects, parts: { overlay } } = api;

defineSlots<{
  default?: (props: { props: typeof overlay.value; rects: ScrimRect[] }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="overlay">
    <slot :props="overlay" :rects="rects" />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="overlay" :ref="overlay.ref">
    <slot :props="overlay" :rects="rects">
      <span
        v-for="r in rects"
        :key="r.key"
        :data-side="r.key"
        :style="r.style"
      />
    </slot>
  </div>
  <component :is="as" v-else-if="visible" v-bind="overlay" :ref="overlay.ref">
    <slot :props="overlay" :rects="rects">
      <span
        v-for="r in rects"
        :key="r.key"
        :data-side="r.key"
        :style="r.style"
      />
    </slot>
  </component>
</template>

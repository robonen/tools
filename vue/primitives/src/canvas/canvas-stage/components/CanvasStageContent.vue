<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Transformed content layer of a `CanvasStageRoot` with intrinsic content-box auto-measurement.
 */
export interface CanvasStageContentProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCanvasStageContext } from '../composables/context';
import { useCanvasStageContent } from '../composables/useCanvasStage';

withDefaults(defineProps<CanvasStageContentProps>(), {
  as: 'div',
});

const stage = injectCanvasStageContext();
const api = useCanvasStageContent({ stage });

defineExpose({ element: api.element, boxElement: api.boxElement });

const { parts: { content, contentBox } } = api;

defineSlots<{
  default?: (props: { props: typeof content.value; boxProps: typeof contentBox.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="content">
    <slot :props="content" :box-props="contentBox" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="content" :ref="content.ref">
    <div v-bind="contentBox" :ref="contentBox.ref">
      <slot :props="content" :box-props="contentBox" />
    </div>
  </div>
  <component :is="as" v-else v-bind="content" :ref="content.ref">
    <div v-bind="contentBox" :ref="contentBox.ref">
      <slot :props="content" :box-props="contentBox" />
    </div>
  </component>
</template>

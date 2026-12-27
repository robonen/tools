<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * The single GPU-composited transformed layer inside `ViewportSurface`.
 */
export interface ViewportContentProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectViewportContext } from '../composables/context';
import { useViewportContent } from '../composables/useViewport';

withDefaults(defineProps<ViewportContentProps>(), {
  as: 'div',
});

const context = injectViewportContext();
const api = useViewportContent({ context });

defineExpose({ element: api.element });

const { parts: { content } } = api;

defineSlots<{
  default?: (props: { props: typeof content.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="content">
    <slot :props="content" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="content" :ref="content.ref">
    <slot :props="content" />
  </div>
  <component :is="as" v-else v-bind="content" :ref="content.ref">
    <slot :props="content" />
  </component>
</template>

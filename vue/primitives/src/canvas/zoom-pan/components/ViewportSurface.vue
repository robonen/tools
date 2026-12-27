<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * The clipping / interaction pane of a `ViewportRoot`.
 */
export interface ViewportSurfaceProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectViewportContext } from '../composables/context';
import { useViewportSurface } from '../composables/useViewport';

withDefaults(defineProps<ViewportSurfaceProps>(), {
  as: 'div',
});

const attrs = useAttrs();
const context = injectViewportContext();
const api = useViewportSurface({
  context,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { parts: { surface } } = api;

defineSlots<{
  default?: (props: { props: typeof surface.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="surface">
    <slot :props="surface" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="surface" :ref="surface.ref">
    <slot :props="surface" />
  </div>
  <component :is="as" v-else v-bind="surface" :ref="surface.ref">
    <slot :props="surface" />
  </component>
</template>

<script lang="ts">
import type { Viewport, ViewportApi, ViewportRootProps } from '../composables/types';

export type { ViewportRootProps };

export interface ViewportRootEmits {
  'update:viewport': [value: Viewport];
  'update:modelValue': [value: Viewport];
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideViewportContext } from '../composables/context';
import { useViewportRoot } from '../composables/useViewport';
import ViewportContent from './ViewportContent.vue';
import ViewportSurface from './ViewportSurface.vue';

const props = withDefaults(defineProps<ViewportRootProps>(), {
  as: 'div',
  viewport: undefined,
  modelValue: undefined,
  defaultViewport: undefined,
  minZoom: undefined,
  maxZoom: undefined,
  axis: undefined,
  panOnDrag: undefined,
  zoomOnScroll: undefined,
  zoomOnPinch: undefined,
  panOnScroll: undefined,
  zoomOnDoubleClick: undefined,
  translateExtent: undefined,
  contentExtent: undefined,
  fitPadding: undefined,
  fitView: undefined,
  zoomActivationKey: undefined,
  disabled: undefined,
  disableKeyboard: undefined,
  agent: undefined,
});

const emit = defineEmits<ViewportRootEmits>();
const attrs = useAttrs();
const slots = useSlots();

const rootApi = useViewportRoot({
  viewport: () => props.viewport,
  modelValue: () => props.modelValue,
  defaultViewport: () => props.defaultViewport,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  axis: () => props.axis,
  panOnDrag: () => props.panOnDrag,
  zoomOnScroll: () => props.zoomOnScroll,
  zoomOnPinch: () => props.zoomOnPinch,
  panOnScroll: () => props.panOnScroll,
  zoomOnDoubleClick: () => props.zoomOnDoubleClick,
  translateExtent: () => props.translateExtent,
  contentExtent: () => props.contentExtent,
  fitPadding: () => props.fitPadding,
  fitView: () => props.fitView,
  zoomActivationKey: () => props.zoomActivationKey,
  disabled: () => props.disabled,
  disableKeyboard: () => props.disableKeyboard,
  ariaLabel: () => typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  agent: props.agent,
  onChange: (vp) => {
    emit('update:viewport', vp);
    emit('update:modelValue', vp);
  },
});

provideViewportContext(rootApi.context);

const hasSurfaceSlot = computed(() => Boolean(slots.surface));

defineExpose({
  element: rootApi.element,
  viewport: rootApi.viewport,
  getViewport: rootApi.getViewport,
  setViewport: rootApi.setViewport,
  zoomIn: rootApi.zoomIn,
  zoomOut: rootApi.zoomOut,
  zoomTo: rootApi.zoomTo,
  zoomToPoint: rootApi.zoomToPoint,
  fit: rootApi.fit,
  center: rootApi.center,
  panBy: rootApi.panBy,
  reset: rootApi.reset,
  screenToContent: rootApi.screenToContent,
  contentToScreen: rootApi.contentToScreen,
});

const { api, parts: { root } } = rootApi;

defineSlots<{
  default?: (props: { props: typeof root.value; api: ViewportApi }) => unknown;
  surface?: (props: { props: typeof root.value; api: ViewportApi }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :api="api" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot v-if="hasSurfaceSlot" name="surface" :props="root" :api="api" />
    <ViewportSurface v-else>
      <ViewportContent>
        <slot :props="root" :api="api" />
      </ViewportContent>
    </ViewportSurface>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot v-if="hasSurfaceSlot" name="surface" :props="root" :api="api" />
    <ViewportSurface v-else>
      <ViewportContent>
        <slot :props="root" :api="api" />
      </ViewportContent>
    </ViewportSurface>
  </component>
</template>

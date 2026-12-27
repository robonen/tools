<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Viewport } from '../../zoom-pan';
import type { CanvasStageApi } from '../composables/context';
import type { CanvasStageAction } from '../composables/useCanvasStage';

/**
 * Headless pan/zoom canvas stage adding `fitView` / `zoomToActual` (`1:1`) / `fitFill`
 * and intrinsic content auto-measurement over `zoom-pan`.
 */
export interface CanvasStageRootProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled viewport (`v-model:viewport`). */
  viewport?: Viewport;
  /** Alias controlled viewport (`v-model`). */
  modelValue?: Viewport;
  /** Uncontrolled initial viewport. @default { x: 0, y: 0, zoom: 1 } */
  defaultViewport?: Viewport;
  /** Minimum zoom level. @default 0.1 */
  minZoom?: number;
  /** Maximum zoom level. @default 8 */
  maxZoom?: number;
  /** Intrinsic content width in content-space px (auto-measured when omitted). */
  contentWidth?: number;
  /** Intrinsic content height in content-space px (auto-measured when omitted). */
  contentHeight?: number;
  /** Fractional inset on each side when fitting, `0–1`. @default 0.1 */
  fitPadding?: number;
  /** Fit content into view once pane + content are measured. @default true */
  fitOnReady?: boolean;
  /** Multiplicative zoom factor per keyboard zoom step. @default 1.2 */
  zoomStep?: number;
  /** Pixel step for arrow-key panning (`Shift` = ×5). @default 40 */
  panStep?: number;
  /** Master interactivity switch (lock). @default false */
  disabled?: boolean;
  /** Disable keyboard a11y layer (downgrades `role` to `'group'`). @default false */
  disableKeyboardA11y?: boolean;
  /** Custom keyboard mapping overriding default stage shortcuts. */
  keymap?: KeymapOverrides<CanvasStageAction>;
}

export interface CanvasStageRootEmits {
  'update:viewport': [value: Viewport];
  'update:modelValue': [value: Viewport];
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useSlots } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideViewportContext } from '../../zoom-pan';
import { provideCanvasStageContext } from '../composables/context';
import { useCanvasStage } from '../composables/useCanvasStage';
import CanvasStageContent from './CanvasStageContent.vue';
import CanvasStagePane from './CanvasStagePane.vue';

const props = withDefaults(defineProps<CanvasStageRootProps>(), {
  as: 'div',
  viewport: undefined,
  modelValue: undefined,
  defaultViewport: undefined,
  minZoom: undefined,
  maxZoom: undefined,
  contentWidth: undefined,
  contentHeight: undefined,
  fitPadding: undefined,
  fitOnReady: undefined,
  zoomStep: undefined,
  panStep: undefined,
  disabled: undefined,
  disableKeyboardA11y: undefined,
  keymap: undefined,
});

const emit = defineEmits<CanvasStageRootEmits>();
const attrs = useAttrs();
const slots = useSlots();

const stage = useCanvasStage({
  viewport: () => props.viewport,
  modelValue: () => props.modelValue,
  defaultViewport: () => props.defaultViewport,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  contentWidth: () => props.contentWidth,
  contentHeight: () => props.contentHeight,
  fitPadding: () => props.fitPadding,
  fitOnReady: () => props.fitOnReady,
  zoomStep: () => props.zoomStep,
  panStep: () => props.panStep,
  disabled: () => props.disabled,
  disableKeyboardA11y: () => props.disableKeyboardA11y,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  keymap: () => props.keymap,
  onChange: (vp) => {
    emit('update:viewport', vp);
    emit('update:modelValue', vp);
  },
});

provideViewportContext(stage.viewportContext);
provideCanvasStageContext(stage.context);

const hasSurfaceSlot = computed(() => Boolean(slots.surface));

defineExpose({
  element: stage.element,
  viewport: stage.viewport,
  contentSize: stage.contentSize,
  getViewport: stage.getViewport,
  setViewport: stage.setViewport,
  zoomIn: stage.zoomIn,
  zoomOut: stage.zoomOut,
  zoomTo: stage.zoomTo,
  fitView: stage.fitView,
  zoomToActual: stage.zoomToActual,
  fitFill: stage.fitFill,
  center: stage.center,
  reset: stage.reset,
});

const { api, parts: { root } } = stage;

defineSlots<{
  default?: (props: { props: typeof root.value; api: CanvasStageApi }) => unknown;
  surface?: (props: { props: typeof root.value; api: CanvasStageApi }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :api="api" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot v-if="hasSurfaceSlot" name="surface" :props="root" :api="api" />
    <CanvasStagePane v-else>
      <CanvasStageContent>
        <slot :props="root" :api="api" />
      </CanvasStageContent>
    </CanvasStagePane>
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot v-if="hasSurfaceSlot" name="surface" :props="root" :api="api" />
    <CanvasStagePane v-else>
      <CanvasStageContent>
        <slot :props="root" :api="api" />
      </CanvasStageContent>
    </CanvasStagePane>
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Inner clipping / measurement box of a `CanvasStageRoot`.
 */
export interface CanvasStagePaneProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}

export interface CanvasStagePaneEmits {
  pane: [el: HTMLElement | null];
}
</script>

<script setup lang="ts">
import { watch } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCanvasStageContext } from '../composables/context';
import { useCanvasStagePane } from '../composables/useCanvasStage';

withDefaults(defineProps<CanvasStagePaneProps>(), {
  as: 'div',
});

const emit = defineEmits<CanvasStagePaneEmits>();

const stage = injectCanvasStageContext();
const api = useCanvasStagePane({ stage });

watch(api.element, (el) => {
  emit('pane', el ?? null);
}, { immediate: true });

defineExpose({ element: api.element });

const { parts: { pane } } = api;

defineSlots<{
  default?: (props: { props: typeof pane.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="pane">
    <slot :props="pane" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="pane" :ref="pane.ref">
    <slot :props="pane" />
  </div>
  <component :is="as" v-else v-bind="pane" :ref="pane.ref">
    <slot :props="pane" />
  </component>
</template>

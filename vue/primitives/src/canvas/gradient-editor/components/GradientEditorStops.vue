<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { GradientStop } from '../composables/utils';

/**
 * Iterator shell rendering `GradientEditorStop` thumbs across the sorted stops.
 */
export interface GradientEditorStopsProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectGradientEditorContext } from '../composables/context';
import { useGradientEditorStops } from '../composables/useGradientEditor';
import GradientEditorStop from './GradientEditorStop.vue';

withDefaults(defineProps<GradientEditorStopsProps>(), {
  as: 'div',
});

const editor = injectGradientEditorContext();
const api = useGradientEditorStops({ editor });

defineExpose({ element: api.element });

const { stops: sortedStops, selectedId, parts: { stops } } = api;

defineSlots<{
  default?: (props: {
    props: typeof stops.value;
    stop?: GradientStop;
    index?: number;
    selected?: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="stops">
    <slot :props="stops" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="stops" :ref="stops.ref">
    <template v-for="(item, index) in sortedStops" :key="item.id">
      <slot
        :props="stops"
        :stop="item"
        :index="index"
        :selected="selectedId === item.id"
      >
        <GradientEditorStop :stop-id="item.id" />
      </slot>
    </template>
  </div>
  <component :is="as" v-else v-bind="stops" :ref="stops.ref">
    <template v-for="(item, index) in sortedStops" :key="item.id">
      <slot
        :props="stops"
        :stop="item"
        :index="index"
        :selected="selectedId === item.id"
      >
        <GradientEditorStop :stop-id="item.id" />
      </slot>
    </template>
  </component>
</template>

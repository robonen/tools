<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ProgressState } from '../composables/context';

/**
 * Visual fill indicator inside `ProgressRoot`, exposing `data-state`,
 * `data-value`, and `data-max` plus matching slot props.
 */
export interface ProgressIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectProgressContext } from '../composables/context';
import { useProgressIndicator } from '../composables/useProgress';

withDefaults(defineProps<ProgressIndicatorProps>(), {
  as: 'div',
});

const api = useProgressIndicator({
  progress: injectProgressContext(),
});

defineExpose({
  $el: api.element,
  element: api.element,
  state: api.state,
  percentage: api.percentage,
});

const { value, max, state, progress, percentage, valueText } = api;
const { indicator } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    value: number | null;
    max: number;
    state: ProgressState;
    progress: number | null;
    percentage: number | null;
    valueText: string | undefined;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="indicator">
    <slot
      :props="indicator"
      :value="value"
      :max="max"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="indicator" :ref="indicator.ref">
    <slot
      :props="indicator"
      :value="value"
      :max="max"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </div>
  <component :is="as" v-else v-bind="indicator" :ref="indicator.ref">
    <slot
      :props="indicator"
      :value="value"
      :max="max"
      :state="state"
      :progress="progress"
      :percentage="percentage"
      :value-text="valueText"
    />
  </component>
</template>

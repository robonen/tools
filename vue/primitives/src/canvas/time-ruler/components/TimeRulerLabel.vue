<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Tick } from '../../../internal/scale';

/**
 * Decorative positioned text label for a `TimeRulerRoot` tick.
 */
export interface TimeRulerLabelProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The tick whose label to render. */
  tick: Tick;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimeRulerLabel } from '../composables/useTimeRuler';

const props = withDefaults(defineProps<TimeRulerLabelProps>(), {
  as: 'span',
});

const api = useTimeRulerLabel({
  tick: () => props.tick,
});

defineExpose({ element: api.element });

const { tick: currentTick, parts: { label } } = api;

defineSlots<{
  default?: (props: { props: typeof label.value; tick: Tick }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" :tick="currentTick" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="label" :ref="label.ref">
    <slot :props="label" :tick="currentTick">{{ currentTick.label }}</slot>
  </span>
  <component :is="as" v-else v-bind="label" :ref="label.ref">
    <slot :props="label" :tick="currentTick">{{ currentTick.label }}</slot>
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Presentational playhead / hover indicator positioned via the ruler's `scale`.
 */
export interface TimeRulerCursorProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Playhead / hover time in seconds. */
  time: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTimeRulerContext } from '../composables/context';
import { useTimeRulerCursor } from '../composables/useTimeRuler';

const props = withDefaults(defineProps<TimeRulerCursorProps>(), {
  as: 'div',
});

const ruler = injectTimeRulerContext();
const api = useTimeRulerCursor({
  ruler,
  time: () => props.time,
});

defineExpose({ element: api.element });

const { time: currentTime, px, parts: { cursor } } = api;

defineSlots<{
  default?: (props: { props: typeof cursor.value; time: number; px: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="cursor">
    <slot :props="cursor" :time="currentTime" :px="px" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="cursor" :ref="cursor.ref">
    <slot :props="cursor" :time="currentTime" :px="px" />
  </div>
  <component :is="as" v-else v-bind="cursor" :ref="cursor.ref">
    <slot :props="cursor" :time="currentTime" :px="px" />
  </component>
</template>

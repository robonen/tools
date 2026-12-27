<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Horizontal `role="slider"` trim handle on a clip's start or end edge.
 */
export interface TimelineClipHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which edge this handle trims. */
  side: 'start' | 'end';
  /** Optional explicit owning clip id (inferred from `TimelineClipContext` when nested). */
  clipId?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineClipHandle } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineClipHandleProps>(), {
  as: 'span',
});

const api = useTimelineClipHandle({
  side: () => props.side,
  clipId: () => props.clipId,
});

defineExpose({ element: api.element });

const { parts: { handle } } = api;

defineSlots<{
  default?: (props: { props: typeof handle.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </span>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" />
  </component>
</template>

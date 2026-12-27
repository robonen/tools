<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineMarqueeRect } from '../composables/context';

/**
 * Marquee selection rectangle overlay inside `TimelineTracks`.
 */
export interface TimelineSelectionProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Keep the overlay mounted even when no marquee drag is active. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineSelection } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineSelectionProps>(), {
  as: 'div',
  forceMount: false,
});

const api = useTimelineSelection({
  forceMount: () => props.forceMount,
});

defineExpose({ element: api.element });

const { active, rect, parts: { selection } } = api;

defineSlots<{
  default?: (props: {
    props: typeof selection.value;
    rect: TimelineMarqueeRect;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="active && as === 'template'" :part="selection">
    <slot :props="selection" :rect="rect" />
  </TemplateMerge>
  <div v-else-if="active && as === 'div'" v-bind="selection" :ref="selection.ref">
    <slot :props="selection" :rect="rect" />
  </div>
  <component :is="as" v-else-if="active" v-bind="selection" :ref="selection.ref">
    <slot :props="selection" :rect="rect" />
  </component>
</template>

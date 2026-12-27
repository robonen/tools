<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineMarqueeRect } from '../composables/context';

/**
 * Scrollable lanes container and marquee selection surface.
 */
export interface TimelineTracksProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Enable marquee drag selection on empty background. @default true */
  marquee?: boolean;
  /** Require Shift to start a marquee. @default false */
  requireShift?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineTracks } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineTracksProps>(), {
  as: 'div',
  marquee: true,
  requireShift: false,
});

const api = useTimelineTracks({
  marquee: () => props.marquee,
  requireShift: () => props.requireShift,
});

defineExpose({ element: api.element });

const { marquee: marqueeRect, parts: { tracks } } = api;

defineSlots<{
  default?: (props: {
    props: typeof tracks.value;
    marquee: TimelineMarqueeRect | null;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="tracks">
    <slot :props="tracks" :marquee="marqueeRect" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="tracks" :ref="tracks.ref">
    <slot :props="tracks" :marquee="marqueeRect" />
  </div>
  <component :is="as" v-else v-bind="tracks" :ref="tracks.ref">
    <slot :props="tracks" :marquee="marqueeRect" />
  </component>
</template>

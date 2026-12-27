<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineClip as TimelineClipData } from '../composables/utils';

/**
 * Draggable, cross-track movable, roving-focusable clip block.
 */
export interface TimelineClipProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Id of the clip this block renders. */
  clipId: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineClip } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineClipProps>(), {
  as: 'div',
});

const api = useTimelineClip({
  clipId: () => props.clipId,
});

defineExpose({ element: api.element });

const { clip: clipRecord, selected, dragging, locked, parts: { clip } } = api;

defineSlots<{
  default?: (props: {
    props: typeof clip.value;
    clip: TimelineClipData | undefined;
    selected: boolean;
    dragging: boolean;
    locked: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="clip">
    <slot
      :props="clip"
      :clip="clipRecord"
      :selected="selected"
      :dragging="dragging"
      :locked="locked"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="clip" :ref="clip.ref">
    <slot
      :props="clip"
      :clip="clipRecord"
      :selected="selected"
      :dragging="dragging"
      :locked="locked"
    />
  </div>
  <component :is="as" v-else v-bind="clip" :ref="clip.ref">
    <slot
      :props="clip"
      :clip="clipRecord"
      :selected="selected"
      :dragging="dragging"
      :locked="locked"
    />
  </component>
</template>

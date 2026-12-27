<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { KeyframeTrackKeyframeData } from '../composables/utils';

/**
 * Interval between two adjacent keyframes — clicking selects the starting keyframe.
 */
export interface KeyframeTrackSegmentProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The id of the keyframe that starts this segment. */
  keyframeId: string;
  /** Sample count for the optional SVG eased value path (`path` slot prop). @default 0 */
  samples?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useKeyframeTrackSegment } from '../composables/useKeyframeTrack';

const props = withDefaults(defineProps<KeyframeTrackSegmentProps>(), {
  as: 'div',
  samples: 0,
});

const api = useKeyframeTrackSegment({
  keyframeId: () => props.keyframeId,
  samples: () => props.samples,
});

defineExpose({ element: api.element });

const { visible, start, end, selected, width, path, parts: { segment } } = api;

defineSlots<{
  default?: (props: {
    props: typeof segment.value;
    start: KeyframeTrackKeyframeData | undefined;
    end: KeyframeTrackKeyframeData | undefined;
    selected: boolean;
    width: number;
    path: string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="segment">
    <slot
      :props="segment"
      :start="start"
      :end="end"
      :selected="selected"
      :width="width"
      :path="path"
    />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="segment" :ref="segment.ref">
    <slot
      :props="segment"
      :start="start"
      :end="end"
      :selected="selected"
      :width="width"
      :path="path"
    />
  </div>
  <component :is="as" v-else-if="visible" v-bind="segment" :ref="segment.ref">
    <slot
      :props="segment"
      :start="start"
      :end="end"
      :selected="selected"
      :width="width"
      :path="path"
    />
  </component>
</template>

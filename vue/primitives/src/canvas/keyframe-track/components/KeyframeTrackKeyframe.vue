<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { KeyframeTrackKeyframeData } from '../composables/utils';

/**
 * Single draggable keyframe on the track, rendered as `role="slider"`.
 */
export interface KeyframeTrackKeyframeProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** The id of the keyframe this slider renders. */
  keyframeId: string;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { useKeyframeTrackKeyframe } from '../composables/useKeyframeTrack';

const props = withDefaults(defineProps<KeyframeTrackKeyframeProps>(), {
  as: 'div',
});

const attrs = useAttrs();

const api = useKeyframeTrackKeyframe({
  keyframeId: () => props.keyframeId,
  labelled: () => Boolean(attrs['aria-label'] || attrs['aria-labelledby']),
});

defineExpose({ element: api.element });

const { visible, keyframe: keyframeRecord, selected, dragging, x, y, parts: { keyframe } } = api;

defineSlots<{
  default?: (props: {
    props: typeof keyframe.value;
    keyframe: KeyframeTrackKeyframeData | undefined;
    selected: boolean;
    dragging: boolean;
    x: number;
    y: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="keyframe">
    <slot
      :props="keyframe"
      :keyframe="keyframeRecord"
      :selected="selected"
      :dragging="dragging"
      :x="x"
      :y="y"
    />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="keyframe" :ref="keyframe.ref">
    <slot
      :props="keyframe"
      :keyframe="keyframeRecord"
      :selected="selected"
      :dragging="dragging"
      :x="x"
      :y="y"
    />
  </div>
  <component :is="as" v-else-if="visible" v-bind="keyframe" :ref="keyframe.ref">
    <slot
      :props="keyframe"
      :keyframe="keyframeRecord"
      :selected="selected"
      :dragging="dragging"
      :x="x"
      :y="y"
    />
  </component>
</template>

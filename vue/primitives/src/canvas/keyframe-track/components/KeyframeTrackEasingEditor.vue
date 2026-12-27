<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { CurveEditorAnchor } from '../../curve-editor';
import type { KeyframeTrackKeyframeData } from '../composables/utils';

/**
 * Embedded bezier `CurveEditor` bound to the selected keyframe's segment easing.
 * Renders nothing unless a keyframe with a following segment is selected.
 */
export interface KeyframeTrackEasingEditorProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Sample count for the rendered easing polyline. @default 256 */
  samples?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useKeyframeTrackEasingEditor } from '../composables/useKeyframeTrack';

const props = withDefaults(defineProps<KeyframeTrackEasingEditorProps>(), {
  as: 'div',
  samples: 256,
});

const api = useKeyframeTrackEasingEditor({
  samples: () => props.samples,
});

defineExpose({ element: api.element });

const { visible, selected, anchors, sample, toLUT, parts: { editor } } = api;

defineSlots<{
  default?: (props: {
    props: typeof editor.value;
    anchors: CurveEditorAnchor[];
    sample: (x: number) => number;
    toLUT: (n?: number) => Float32Array;
    keyframe: KeyframeTrackKeyframeData | null;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="visible && as === 'template'" :part="editor">
    <slot
      :props="editor"
      :anchors="anchors"
      :sample="sample"
      :to-l-u-t="toLUT"
      :keyframe="selected"
    />
  </TemplateMerge>
  <div v-else-if="visible && as === 'div'" v-bind="editor" :ref="editor.ref">
    <slot
      :props="editor"
      :anchors="anchors"
      :sample="sample"
      :to-l-u-t="toLUT"
      :keyframe="selected"
    />
  </div>
  <component :is="as" v-else-if="visible" v-bind="editor" :ref="editor.ref">
    <slot
      :props="editor"
      :anchors="anchors"
      :sample="sample"
      :to-l-u-t="toLUT"
      :keyframe="selected"
    />
  </component>
</template>

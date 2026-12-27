export { default as KeyframeTrackEasingEditor } from './components/KeyframeTrackEasingEditor.vue';
export type { KeyframeTrackEasingEditorProps } from './components/KeyframeTrackEasingEditor.vue';

export { default as KeyframeTrackKeyframe } from './components/KeyframeTrackKeyframe.vue';
export type { KeyframeTrackKeyframeProps } from './components/KeyframeTrackKeyframe.vue';

export { default as KeyframeTrackRoot } from './components/KeyframeTrackRoot.vue';
export type { KeyframeTrackRootEmits, KeyframeTrackRootProps } from './components/KeyframeTrackRoot.vue';

export { default as KeyframeTrackSegment } from './components/KeyframeTrackSegment.vue';
export type { KeyframeTrackSegmentProps } from './components/KeyframeTrackSegment.vue';

export {
  injectKeyframeTrackContext,
  type KeyframeTrackContext,
  provideKeyframeTrackContext,
  useKeyframeTrackContext,
} from './composables/context';

export {
  useKeyframeTrack,
  useKeyframeTrackEasingEditor,
  type UseKeyframeTrackEasingEditorOptions,
  type UseKeyframeTrackEasingEditorReturn,
  useKeyframeTrackKeyframe,
  type UseKeyframeTrackKeyframeOptions,
  type UseKeyframeTrackKeyframeReturn,
  type UseKeyframeTrackOptions,
  type UseKeyframeTrackReturn,
  useKeyframeTrackSegment,
  type UseKeyframeTrackSegmentOptions,
  type UseKeyframeTrackSegmentReturn,
} from './composables/useKeyframeTrack';

export {
  clampKeyframeTime,
  DEFAULT_KEYFRAME_EASING,
  defaultKeyframeValueText,
  type KeyframeTrackDirection,
  type KeyframeTrackKeyframeData,
  sampleKeyframes,
  snapTimeToFrame,
  sortKeyframes,
} from './composables/utils';

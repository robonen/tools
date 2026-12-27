import type { UseKeyframeTrackReturn } from './useKeyframeTrack';
import { useContextFactory } from '@robonen/vue';

export { DEFAULT_KEYFRAME_EASING, type KeyframeTrackKeyframeData } from './utils';

export type KeyframeTrackContext = UseKeyframeTrackReturn;

const ctx = useContextFactory<KeyframeTrackContext>('KeyframeTrackContext');

export const provideKeyframeTrackContext = ctx.provide;
export const injectKeyframeTrackContext = ctx.inject;
export const useKeyframeTrackContext = ctx.inject;

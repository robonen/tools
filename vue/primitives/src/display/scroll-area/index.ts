export { default as ScrollAreaCorner, type ScrollAreaCornerProps } from './components/ScrollAreaCorner.vue';
export { default as ScrollAreaRoot, type ScrollAreaRootProps } from './components/ScrollAreaRoot.vue';
export { default as ScrollAreaScrollbar, type ScrollAreaScrollbarProps } from './components/ScrollAreaScrollbar.vue';
export {
  default as ScrollAreaScrollbarGlimpse,
  type ScrollAreaScrollbarGlimpseProps,
} from './components/ScrollAreaScrollbarGlimpse.vue';
export { default as ScrollAreaThumb, type ScrollAreaThumbProps } from './components/ScrollAreaThumb.vue';
export { default as ScrollAreaViewport, type ScrollAreaViewportProps } from './components/ScrollAreaViewport.vue';
export {
  injectScrollAreaContext,
  injectScrollAreaScrollbarContext,
  provideScrollAreaContext,
  provideScrollAreaRootContext,
  provideScrollAreaScrollbarContext,
  type ScrollAreaRootContext,
  type ScrollAreaScrollbarContext,
  useScrollAreaRootContext,
  useScrollAreaScrollbarContext,
} from './composables/context';
export {
  useScrollArea,
  type UseScrollAreaOptions,
  type UseScrollAreaReturn,
} from './composables/useScrollArea';
export {
  type ScrollbarKeyAction,
  useScrollAreaCorner,
  type UseScrollAreaCornerOptions,
  type UseScrollAreaCornerReturn,
  useScrollAreaScrollbar,
  type UseScrollAreaScrollbarOptions,
  type UseScrollAreaScrollbarReturn,
  useScrollAreaThumb,
  type UseScrollAreaThumbOptions,
  type UseScrollAreaThumbReturn,
  useScrollAreaViewport,
  type UseScrollAreaViewportOptions,
  type UseScrollAreaViewportReturn,
} from './composables/useScrollAreaParts';
export {
  addUnlinkedScrollListener,
  getScrollPositionFromPointer,
  getThumbOffsetFromScroll,
  getThumbRatio,
  getThumbSize,
  isScrollingWithinScrollbarBounds,
  type ScrollAreaOrientation,
  type ScrollAreaSizes,
  type ScrollAreaType,
  type ScrollDirection,
  toInt,
} from './composables/utils';

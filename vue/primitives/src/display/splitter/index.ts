export { default as SplitterGroup } from './components/SplitterGroup.vue';
export type { SplitterGroupProps } from './components/SplitterGroup.vue';
export { default as SplitterPanel } from './components/SplitterPanel.vue';
export type { SplitterPanelProps } from './components/SplitterPanel.vue';
export { default as SplitterResizeHandle } from './components/SplitterResizeHandle.vue';
export type { SplitterResizeHandleProps } from './components/SplitterResizeHandle.vue';
export { injectSplitterGroupContext, provideSplitterGroupContext } from './composables/context';
export {
  collapsePanelLayout,
  computeInitialLayout,
  expandPanelLayout,
  resizeAdjacentPanels,
  setPanelSizeLayout,
} from './composables/layout';
export type { PanelConstraints } from './composables/layout';
export {
  useSplitterGroup,
  useSplitterPanel,
  useSplitterResizeHandle,
} from './composables/useSplitter';
export type {
  SplitterChangeReason,
  SplitterDirection,
  SplitterHandleState,
  SplitterKeyAction,
  UseSplitterGroupOptions,
  UseSplitterGroupReturn,
  UseSplitterPanelOptions,
  UseSplitterPanelReturn,
  UseSplitterResizeHandleOptions,
  UseSplitterResizeHandleReturn,
} from './composables/useSplitter';

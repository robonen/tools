export {
  default as TreeItem,
  type TreeItemEmits,
  type TreeItemProps,
} from './components/TreeItem.vue';
export {
  default as TreeRoot,
  type TreeModelValue,
  type TreeRootEmits,
  type TreeRootProps,
} from './components/TreeRoot.vue';
export {
  default as TreeVirtualizer,
  type TreeVirtualizerProps,
} from './components/TreeVirtualizer.vue';

export {
  injectTreeContext,
  provideTreeContext,
  type TreeContext,
  TreeCtx,
  type TreeSelectionBehavior,
  useTreeContext,
} from './composables/context';
export {
  collectDescendantKeys,
  type FlatItem,
  flattenAll,
  flattenVisible,
  keysBetween,
} from './composables/flatten';
export {
  type RegisteredTreeItem,
  type TreeExpandChangeReason,
  type TreeItemBindingsOptions,
  type TreeNavAction,
  type TreeSelectChangeReason,
  type TreeVirtualAdapter,
  useTree,
  type UseTreeOptions,
  type UseTreeReturn,
} from './composables/useTree';
export {
  TREE_SELECT_EVENT,
  TREE_TOGGLE_EVENT,
  type TreeItemSelectEvent,
  type TreeItemSelectEventDetail,
  type TreeItemToggleEvent,
  useTreeItem,
  type UseTreeItemOptions,
  type UseTreeItemReturn,
  useTreeVirtualizer,
  type UseTreeVirtualizerOptions,
  type UseTreeVirtualizerReturn,
} from './composables/useTreeItem';

export { default as TagGroupItem } from './components/TagGroupItem.vue';
export type { TagGroupItemProps } from './components/TagGroupItem.vue';
export { default as TagGroupList } from './components/TagGroupList.vue';
export type { TagGroupListProps } from './components/TagGroupList.vue';
export { default as TagGroupRemove } from './components/TagGroupRemove.vue';
export type { TagGroupRemoveProps } from './components/TagGroupRemove.vue';
export { default as TagGroupRoot } from './components/TagGroupRoot.vue';
export type { TagGroupRootProps } from './components/TagGroupRoot.vue';
export {
  injectTagGroupContext,
  injectTagGroupItemContext,
  provideTagGroupContext,
  provideTagGroupItemContext,
} from './composables/context';
export { useTagGroup, useTagGroupItem } from './composables/useTagGroup';
export type {
  TagGroupChangeReason,
  TagGroupSelectionMode,
  UseTagGroupItemOptions,
  UseTagGroupItemReturn,
  UseTagGroupOptions,
  UseTagGroupReturn,
} from './composables/useTagGroup';

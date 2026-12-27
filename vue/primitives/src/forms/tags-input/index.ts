export { default as TagsInputRoot } from './components/TagsInputRoot.vue';
export type { TagsInputRootProps } from './components/TagsInputRoot.vue';
export { default as TagsInputInput } from './components/TagsInputInput.vue';
export type { TagsInputInputProps } from './components/TagsInputInput.vue';
export { default as TagsInputItem } from './components/TagsInputItem.vue';
export type { TagsInputItemProps } from './components/TagsInputItem.vue';
export { default as TagsInputItemText } from './components/TagsInputItemText.vue';
export type { TagsInputItemTextProps } from './components/TagsInputItemText.vue';
export { default as TagsInputItemDelete } from './components/TagsInputItemDelete.vue';
export type { TagsInputItemDeleteProps } from './components/TagsInputItemDelete.vue';
export { default as TagsInputClear } from './components/TagsInputClear.vue';
export type { TagsInputClearProps } from './components/TagsInputClear.vue';
export {
  injectTagsInputContext,
  injectTagsInputItemContext,
  type TagsInputContext,
  type TagsInputItemContext,
  provideTagsInputContext,
  provideTagsInputItemContext,
} from './composables/context';
export {
  type TagsInputAction,
  type TagsInputChangeReason,
  type TagsInputInvalidReason,
  type TagValue,
  useTagsInput,
  type UseTagsInputOptions,
  type UseTagsInputReturn,
} from './composables/useTagsInput';
export {
  type TagsInputMembership,
  useTagsInputItem,
  type UseTagsInputItemOptions,
  type UseTagsInputItemReturn,
} from './composables/useTagsInputItem';

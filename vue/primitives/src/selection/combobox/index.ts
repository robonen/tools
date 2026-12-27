export { default as ComboboxAnchor } from './components/ComboboxAnchor.vue';
export { default as ComboboxArrow } from './components/ComboboxArrow.vue';
export { default as ComboboxCancel } from './components/ComboboxCancel.vue';
export { default as ComboboxContent, default as ComboboxContentImpl } from './components/ComboboxContent.vue';
export { default as ComboboxEmpty } from './components/ComboboxEmpty.vue';
export { default as ComboboxGroup } from './components/ComboboxGroup.vue';
export { default as ComboboxInput } from './components/ComboboxInput.vue';
export { default as ComboboxItem } from './components/ComboboxItem.vue';
export { default as ComboboxItemIndicator } from './components/ComboboxItemIndicator.vue';
export { default as ComboboxLabel } from './components/ComboboxLabel.vue';
export { default as ComboboxPortal } from './components/ComboboxPortal.vue';
export { default as ComboboxRoot } from './components/ComboboxRoot.vue';
export { default as ComboboxSeparator } from './components/ComboboxSeparator.vue';
export { default as ComboboxTrigger } from './components/ComboboxTrigger.vue';
export { default as ComboboxViewport } from './components/ComboboxViewport.vue';
export { default as ComboboxVirtualizer } from './components/ComboboxVirtualizer.vue';

export type { ComboboxAnchorProps } from './components/ComboboxAnchor.vue';
export type { ComboboxArrowProps } from './components/ComboboxArrow.vue';
export type { ComboboxCancelProps } from './components/ComboboxCancel.vue';
export type {
  ComboboxContentEmits,
  ComboboxContentImplEmits,
  ComboboxContentImplProps,
  ComboboxContentProps,
} from './components/ComboboxContent.vue';
export type { ComboboxEmptyProps } from './components/ComboboxEmpty.vue';
export type { ComboboxGroupProps } from './components/ComboboxGroup.vue';
export type { ComboboxInputEmits, ComboboxInputProps } from './components/ComboboxInput.vue';
export type { ComboboxItemEmits, ComboboxItemProps } from './components/ComboboxItem.vue';
export type { ComboboxItemIndicatorProps } from './components/ComboboxItemIndicator.vue';
export type { ComboboxLabelProps } from './components/ComboboxLabel.vue';
export type { ComboboxPortalProps } from './components/ComboboxPortal.vue';
export type {
  ComboboxModelValue,
  ComboboxRootEmits,
  ComboboxRootProps,
} from './components/ComboboxRoot.vue';
export type { ComboboxSeparatorProps } from './components/ComboboxSeparator.vue';
export type { ComboboxTriggerProps } from './components/ComboboxTrigger.vue';
export type { ComboboxViewportProps } from './components/ComboboxViewport.vue';
export type { ComboboxVirtualizerProps } from './components/ComboboxVirtualizer.vue';

export {
  injectComboboxContentContext,
  injectComboboxContext,
  injectComboboxGroupContext,
  injectComboboxItemContext,
  injectComboboxVirtualRowContext,
  provideComboboxContentContext,
  provideComboboxContext,
  provideComboboxGroupContext,
  provideComboboxItemContext,
  provideComboboxRootContext,
  provideComboboxVirtualRowContext,
  useComboboxContentContext,
  useComboboxGroupContext,
  useComboboxItemContext,
  useComboboxRootContext,
} from './composables/context';
export type {
  ComboboxContentContext,
  ComboboxContext,
  ComboboxGroupContext,
  ComboboxItemContext,
  ComboboxRootContext,
  ComboboxVirtualRowContext,
} from './composables/context';

export {
  accentInsensitiveContains,
  defaultComboboxFilter,
  foldAccents,
} from './composables/filter';
export type {
  AcceptableValue,
  ComboboxAcceptableValue,
  ComboboxFilterFunction,
  ComboboxFilterItem,
  ComboboxFilterState,
} from './composables/filter';

export { useCombobox } from './composables/useCombobox';
export type {
  ComboboxHighlightPayload,
  ComboboxItemInfo,
  ComboboxMembership,
  ComboboxMoveStep,
  ComboboxOpenChangeReason,
  ComboboxOptionGroup,
  ComboboxOptionInput,
  ComboboxOptionItem,
  ComboboxRegisteredItem,
  ComboboxSearchChangeReason,
  ComboboxValueChangeReason,
  ComboboxVirtualNavigationAdapter,
  UseComboboxOptions,
  UseComboboxReturn,
} from './composables/useCombobox';

export {
  useComboboxContent,
  useComboboxViewport,
  useComboboxVirtualizer,
} from './composables/useComboboxContent';
export type {
  ComboboxPosition,
  UseComboboxContentOptions,
  UseComboboxContentReturn,
  UseComboboxViewportOptions,
  UseComboboxViewportReturn,
  UseComboboxVirtualizerOptions,
  UseComboboxVirtualizerReturn,
} from './composables/useComboboxContent';

export {
  useComboboxAnchor,
  useComboboxCancel,
  useComboboxInput,
  useComboboxTrigger,
} from './composables/useComboboxInput';
export type {
  ComboboxNavAction,
  UseComboboxAnchorOptions,
  UseComboboxAnchorReturn,
  UseComboboxCancelOptions,
  UseComboboxCancelReturn,
  UseComboboxInputOptions,
  UseComboboxInputReturn,
  UseComboboxTriggerOptions,
  UseComboboxTriggerReturn,
} from './composables/useComboboxInput';

export {
  COMBOBOX_ITEM_SELECT_EVENT,
  useComboboxEmpty,
  useComboboxGroup,
  useComboboxItem,
  useComboboxItemIndicator,
  useComboboxLabel,
  useComboboxSeparator,
} from './composables/useComboboxItem';
export type {
  ComboboxItemIndicatorTarget,
  ComboboxItemSelectDetail,
  ComboboxItemSelectEvent,
  UseComboboxEmptyOptions,
  UseComboboxEmptyReturn,
  UseComboboxGroupOptions,
  UseComboboxGroupReturn,
  UseComboboxItemIndicatorOptions,
  UseComboboxItemIndicatorReturn,
  UseComboboxItemOptions,
  UseComboboxItemReturn,
  UseComboboxLabelOptions,
  UseComboboxLabelReturn,
  UseComboboxSeparatorReturn,
} from './composables/useComboboxItem';

export { default as EditableRoot } from './components/EditableRoot.vue';
export type { EditableRootProps } from './components/EditableRoot.vue';
export { default as EditableArea } from './components/EditableArea.vue';
export type { EditableAreaProps } from './components/EditableArea.vue';
export { default as EditablePreview } from './components/EditablePreview.vue';
export type { EditablePreviewProps } from './components/EditablePreview.vue';
export { default as EditableInput } from './components/EditableInput.vue';
export type { EditableInputProps } from './components/EditableInput.vue';
export { default as EditableEditTrigger } from './components/EditableEditTrigger.vue';
export type { EditableEditTriggerProps } from './components/EditableEditTrigger.vue';
export { default as EditableSubmitTrigger } from './components/EditableSubmitTrigger.vue';
export type { EditableSubmitTriggerProps } from './components/EditableSubmitTrigger.vue';
export { default as EditableCancelTrigger } from './components/EditableCancelTrigger.vue';
export type { EditableCancelTriggerProps } from './components/EditableCancelTrigger.vue';
export { type EditableContext, injectEditableContext, provideEditableContext } from './composables/context';
export {
  type EditableAction,
  type EditableActivationMode,
  type EditableChangeReason,
  type EditableEditingReason,
  type EditablePlaceholder,
  type EditableSubmitMode,
  useEditable,
  type UseEditableOptions,
  type UseEditableReturn,
} from './composables/useEditable';

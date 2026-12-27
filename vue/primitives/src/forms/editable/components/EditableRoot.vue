<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { EditableAction, EditableActivationMode, EditablePlaceholder, EditableSubmitMode } from '../composables/useEditable';

/**
 * Text shown as is until edited in place: titles, labels, table cells.
 * Holds the value (`v-model`) and whether it is being edited
 * (`v-model:editing`). Contains an `EditableArea` with an `EditablePreview`
 * and an `EditableInput`, and optional edit, submit and cancel triggers.
 * Enter or leaving the field saves the draft, Escape drops it, as
 * `submitMode` says.
 */
// The `submit` and `cancel` events carry the field's own payloads, not the DOM events of the same name.
export interface EditableRootProps extends /* @vue-ignore */ Omit<PrimitiveAttributes, 'onSubmit' | 'onCancel'> {
  /** The controlled value (`v-model`). */
  modelValue?: string;
  /** Initial value while uncontrolled, and the one a form reset restores. @default '' */
  defaultValue?: string;
  /** Whether it is being edited (`v-model:editing`). */
  editing?: boolean;
  /** Starts in editing. */
  defaultEditing?: boolean;
  /** The text for an empty value: one for both, or `{ edit, preview }`. @default 'Enter text…' */
  placeholder?: string | EditablePlaceholder;
  /** What turns the preview into the input. @default 'focus' */
  activationMode?: EditableActivationMode;
  /** What saves the draft. @default 'blur' */
  submitMode?: EditableSubmitMode;
  /** Selects the text when editing starts. */
  selectOnFocus?: boolean;
  /** The input is as wide as the text (preview and input share a grid cell). */
  autoResize?: boolean;
  maxLength?: number;
  disabled?: boolean;
  readonly?: boolean;
  /** An empty value makes the form invalid. */
  required?: boolean;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** The input's id, for a `<label for>`. */
  id?: string;
  /** Form field name; a hidden input submits the value. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** Extra key bindings for the input and the preview; `null` removes one. */
  keymap?: Keymap<EditableAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideEditableContext } from '../composables/context';
import { useEditable } from '../composables/useEditable';

const props = withDefaults(defineProps<EditableRootProps>(), {
  modelValue: undefined,
  editing: undefined,
  selectOnFocus: undefined,
  autoResize: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  'update:editing': [editing: boolean];
  /** The draft was saved (also when it did not change). */
  submit: [value: string];
  /** The draft was dropped. */
  cancel: [];
}>();

const api = useEditable({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  editing: () => props.editing,
  defaultEditing: props.defaultEditing,
  placeholder: () => props.placeholder,
  activationMode: () => props.activationMode,
  submitMode: () => props.submitMode,
  selectOnFocus: () => props.selectOnFocus,
  autoResize: () => props.autoResize,
  maxLength: () => props.maxLength,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  dir: () => props.dir,
  id: () => props.id,
  name: () => props.name,
  form: () => props.form,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onEditingChange: editing => emit('update:editing', editing),
  onSubmit: value => emit('submit', value),
  onCancel: () => emit('cancel'),
});

provideEditableContext(api);

// Plain calls: bound as handlers, they would get the event as change details.
const edit = () => api.edit();
const submit = () => api.submit();
const cancel = () => api.cancel();

defineExpose({ element: api.element, value: api.value, edit, submit, cancel });

const { root, hiddenInput } = api.parts;
const { value, draft, editing: isEditing, isEmpty, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="value" :draft="draft" :editing="isEditing" :is-empty="isEmpty" :edit="edit" :submit="submit" :cancel="cancel" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :draft="draft" :editing="isEditing" :is-empty="isEmpty" :edit="edit" :submit="submit" :cancel="cancel" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :draft="draft" :editing="isEditing" :is-empty="isEmpty" :edit="edit" :submit="submit" :cancel="cancel" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </component>
</template>

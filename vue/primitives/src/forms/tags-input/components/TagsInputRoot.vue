<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { TagValue, TagsInputAction, TagsInputInvalidReason } from '../composables/useTagsInput';

/**
 * Free text entered as a list of tags: recipients, keywords, filters. Holds
 * the tags (`v-model`); contains a `TagsInputItem` per tag (with
 * `TagsInputItemText` and `TagsInputItemDelete`), a `TagsInputInput`, and an
 * optional `TagsInputClear`. Enter and the `delimiter` add the typed text;
 * Backspace and the arrows select and remove tags. With a `name`, the form
 * gets an entry per tag.
 */
export interface TagsInputRootProps<T extends TagValue = string> extends /* @vue-ignore */ Omit<PrimitiveAttributes, 'onInvalid'> {
  /** The controlled tags (`v-model`); `null` counts as none. */
  modelValue?: T[] | null;
  /** Initial tags while uncontrolled, and the ones a form reset restores. @default [] */
  defaultValue?: T[];
  /** What splits typed or pasted text into tags. @default ',' */
  delimiter?: string | RegExp;
  /** A paste becomes tags. */
  addOnPaste?: boolean;
  /** Tab adds the typed text. */
  addOnTab?: boolean;
  /** Leaving the field adds the typed text. */
  addOnBlur?: boolean;
  /** Allows the same tag twice. */
  duplicate?: boolean;
  /** At most this many tags; `0`: no limit. @default 0 */
  max?: number;
  disabled?: boolean;
  /** No tags make the form invalid. */
  required?: boolean;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** The input's id, for a `<label for>`. */
  id?: string;
  /** Form field name; the form gets an entry per tag. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** Makes a tag from typed text. Needed for object tags. */
  convertValue?: (text: string) => T;
  /** A tag's text. @default `String(tag)` */
  displayValue?: (tag: T) => string;
  /** Extra key bindings for the input; `null` removes one. */
  keymap?: Keymap<TagsInputAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T extends TagValue = string">
import type { TagsInputContext } from '../composables/context';
import { TemplateMerge } from '../../../core/parts';
import { provideTagsInputContext } from '../composables/context';
import { useTagsInput } from '../composables/useTagsInput';

const props = withDefaults(defineProps<TagsInputRootProps<T>>(), {
  modelValue: undefined,
  addOnPaste: undefined,
  addOnTab: undefined,
  addOnBlur: undefined,
  duplicate: undefined,
  disabled: undefined,
  required: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [tags: T[]];
  addTag: [tag: T];
  /** Also for each tag a clear removes. */
  removeTag: [tag: T];
  /** A tag was refused: already there, or the limit is reached. */
  invalid: [tag: T, reason: TagsInputInvalidReason];
}>();

const api = useTagsInput<T>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  delimiter: () => props.delimiter,
  addOnPaste: () => props.addOnPaste,
  addOnTab: () => props.addOnTab,
  addOnBlur: () => props.addOnBlur,
  duplicate: () => props.duplicate,
  max: () => props.max,
  disabled: () => props.disabled,
  required: () => props.required,
  dir: () => props.dir,
  id: () => props.id,
  name: () => props.name,
  form: () => props.form,
  convertValue: props.convertValue,
  displayValue: props.displayValue,
  keymap: () => props.keymap,
  onChange: tags => emit('update:modelValue', tags),
  onAdd: tag => emit('addTag', tag),
  onRemove: tag => emit('removeTag', tag),
  onInvalid: (tag, reason) => emit('invalid', tag, reason),
});

provideTagsInputContext(api as unknown as TagsInputContext);

// Plain calls: bound as handlers, they would get the event as change details.
const add = (text: string) => api.add(text);
const clear = () => api.clear();

defineExpose({ element: api.element, tags: api.tags, add, clear, focus: () => api.inputElement.value?.focus() });

const { root } = api.parts;
const { tags, invalid, hiddenInputs } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// inputs are inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :tags="tags" :invalid="invalid" :add="add" :clear="clear" />
    </TemplateMerge>
    <input v-for="(input, i) in hiddenInputs" :key="i" v-bind="input">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :tags="tags" :invalid="invalid" :add="add" :clear="clear" />
    <input v-for="(input, i) in hiddenInputs" :key="i" v-bind="input">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :tags="tags" :invalid="invalid" :add="add" :clear="clear" />
    <input v-for="(input, i) in hiddenInputs" :key="i" v-bind="input">
  </component>
</template>

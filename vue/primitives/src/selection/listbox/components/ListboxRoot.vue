<script lang="ts">
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { ListboxOrientation } from '../composables/useListbox';

/**
 * A list of options to choose one or several of (WAI-ARIA listbox). Holds
 * the selection (`v-model` or `defaultValue`; an array with `multiple`),
 * compared with `by` (deep equality by default). Focus stays on the list and
 * `aria-activedescendant` announces the highlighted option: arrows,
 * Home/End and PageUp/PageDown move it, typing jumps by text, Enter and Space
 * select, Ctrl/Cmd+A selects all (multiple). With a `name`, each selected
 * value is submitted with the form.
 */
export interface ListboxRootProps<V = unknown> {
  modelValue?: V | V[];
  defaultValue?: V | V[];
  multiple?: boolean;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** `'toggle'` or `'replace'` (Ctrl/Cmd+click toggles, Shift selects a range). @default 'toggle' */
  selectionBehavior?: SelectionBehavior;
  /** @default 'vertical' */
  orientation?: ListboxOrientation;
  /** Reading direction for horizontal arrows. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Wrap arrow navigation at the ends. @default false */
  loop?: boolean;
  disabled?: boolean;
  /** Highlight the option under the pointer. */
  highlightOnHover?: boolean;
  /** Form field name; each selected value is submitted under it. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** Extra key bindings for moving the highlight; `null` removes one. */
  keymap?: Keymap<RovingAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="V = unknown">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { provideListboxContext } from '../composables/context';
import { useListbox } from '../composables/useListbox';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ListboxRootProps<V>>(), {
  modelValue: undefined,
  multiple: undefined,
  loop: undefined,
  disabled: undefined,
  highlightOnHover: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: V | V[] | undefined];
  /** The highlighted option changed (`undefined`: none). */
  highlight: [value: V | undefined];
}>();

const api = useListbox<V>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  multiple: () => props.multiple,
  by: props.by,
  selectionBehavior: () => props.selectionBehavior,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  highlightOnHover: () => props.highlightOnHover,
  name: () => props.name,
  form: () => props.form,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onHighlight: value => emit('highlight', value),
});

provideListboxContext(api as never);
defineExpose({ value: api.value, highlighted: api.highlighted, highlight: api.highlight, highlightFirst: api.highlightFirst, items: api.collection.items });

const { root } = api.parts;
const { value: selected, inputs } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="selected" />
    </TemplateMerge>
    <input v-for="input in inputs" :key="input.value" v-bind="input">
  </template>
  <div v-else-if="as === 'div'" v-bind="mergeProps(root, $attrs)">
    <slot :value="selected" />
    <input v-for="input in inputs" :key="input.value" v-bind="input">
  </div>
  <component :is="as" v-else v-bind="mergeProps(root, $attrs)">
    <slot :value="selected" />
    <input v-for="input in inputs" :key="input.value" v-bind="input">
  </component>
</template>

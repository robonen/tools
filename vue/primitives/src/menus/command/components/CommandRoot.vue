<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { Component } from 'vue';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { CommandFilterFunction } from '../composables/filter';
import type { CommandNavAction } from '../composables/useCommand';

export type CommandModel<V, M extends boolean> = M extends true ? V[] : V;

/**
 * Root of a searchable, keyboard-first command palette and picker: owns the
 * search query, ranked fuzzy/keyword filtering, active-descendant highlight,
 * single/multiple selection, polite result-count announcements, and optional
 * native form submission.
 */
export interface CommandRootProps<V = string, M extends boolean = false> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled selection (`v-model`): a value, or an array when `multiple`. */
  modelValue?: CommandModel<V, M>;
  /** Uncontrolled initial selection. */
  defaultValue?: CommandModel<V, M>;
  /** Allow selecting multiple items (`modelValue` becomes `V[]`). @default false */
  multiple?: M;
  /** How item values are compared: a property key or a comparator. @default deep equality */
  by?: SelectionBy<V>;
  /** `'replace'` or `'toggle'`. Defaults to `'toggle'` when `multiple` is true, else `'replace'`. */
  selectionBehavior?: SelectionBehavior;
  /** Controlled search query (`v-model:searchTerm`). */
  searchTerm?: string;
  /** Uncontrolled initial search query. @default '' */
  defaultSearchTerm?: string;
  /** Custom scoring filter returning `0..1` (`0` hides the item). */
  filter?: CommandFilterFunction;
  /** Automatically filter and rank items by `searchTerm`. @default true */
  shouldFilter?: boolean;
  /** Wrap keyboard navigation at the ends of the list. @default false */
  loop?: boolean;
  /** Disable the entire command palette. @default false */
  disabled?: boolean;
  /** Highlight items under mouse/pen movement. @default true */
  highlightOnHover?: boolean;
  /** Clear `searchTerm` automatically when an item is selected. @default false */
  resetSearchOnSelect?: boolean;
  /** Accessible name for the palette, search box, and option list. @default 'Command palette' */
  label?: string;
  /** Writing direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: Direction;
  /** Native `<form>` field name; submits one hidden input per selected value. */
  name?: string;
  /** External `<form>` id to associate hidden inputs with. */
  form?: string;
  /** Require at least one committed value for native form validation. @default false */
  required?: boolean;
  /** Extra key bindings for moving the highlight. */
  keymap?: Keymap<CommandNavAction>;
  /** Base id for generated ARIA element ids. */
  id?: string;
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}

export interface CommandRootEmits<V = string, M extends boolean = false> {
  'update:modelValue': [value: M extends true ? V[] : V | undefined];
  'update:searchTerm': [value: string];
  highlight: [value: V | undefined];
}
</script>

<script setup lang="ts" generic="V = string, M extends boolean = false">
import { TemplateMerge } from '../../../core/parts';
import { provideCommandContext } from '../composables/context';
import { useCommand } from '../composables/useCommand';

const props = withDefaults(defineProps<CommandRootProps<V, M>>(), {
  modelValue: undefined,
  multiple: undefined,
  searchTerm: undefined,
  shouldFilter: undefined,
  loop: undefined,
  disabled: undefined,
  highlightOnHover: undefined,
  resetSearchOnSelect: undefined,
  required: undefined,
  as: 'div',
});

const emit = defineEmits<CommandRootEmits<V, M>>();

const isMultiple = () => props.multiple === true || (props.multiple as unknown) === '';

const api = useCommand<V>({
  modelValue: () => props.modelValue as V | V[] | undefined,
  defaultValue: props.defaultValue as V | V[] | undefined,
  multiple: isMultiple,
  by: props.by,
  selectionBehavior: () => props.selectionBehavior,
  searchTerm: () => props.searchTerm,
  defaultSearchTerm: () => props.defaultSearchTerm,
  filter: () => props.filter,
  shouldFilter: () => props.shouldFilter,
  loop: () => props.loop,
  disabled: () => props.disabled,
  highlightOnHover: () => props.highlightOnHover,
  resetSearchOnSelect: () => props.resetSearchOnSelect,
  label: () => props.label,
  dir: () => props.dir,
  name: () => props.name,
  form: () => props.form,
  required: () => props.required,
  keymap: () => props.keymap,
  id: () => props.id,
  onChange: val => emit('update:modelValue', val as never),
  onSearchChange: term => emit('update:searchTerm', term),
  onHighlight: val => emit('highlight', val),
});

provideCommandContext(api as never);

defineExpose({
  element: api.element,
  value: api.value,
  searchTerm: api.searchTerm,
  highlighted: api.highlighted,
  selectedValue: api.highlighted,
  filteredCount: api.filteredCount,
  selectableValues: api.selectableValues,
  getSelectableItems: () => api.selectableValues.value,
  highlight: api.highlight,
  setSelectedValue: api.highlight,
  commitHighlighted: api.commitHighlighted,
  commitSelected: api.commitHighlighted,
  clear: api.clear,
});

const { parts: { root, liveRegion }, value, searchTerm: currentSearch, highlighted, filteredCount, announceText, hiddenInputs } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <span v-bind="liveRegion">{{ announceText }}</span>
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :value="value"
        :model-value="value"
        :search-term="currentSearch"
        :highlighted="highlighted"
        :selected-value="highlighted"
        :filtered-count="filteredCount"
      />
    </TemplateMerge>
    <input v-for="(inp, idx) in hiddenInputs" :key="idx" v-bind="inp">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <span v-bind="liveRegion">{{ announceText }}</span>
    <slot
      :props="root"
      :value="value"
      :model-value="value"
      :search-term="currentSearch"
      :highlighted="highlighted"
      :selected-value="highlighted"
      :filtered-count="filteredCount"
    />
    <input v-for="(inp, idx) in hiddenInputs" :key="idx" v-bind="inp">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <span v-bind="liveRegion">{{ announceText }}</span>
    <slot
      :props="root"
      :value="value"
      :model-value="value"
      :search-term="currentSearch"
      :highlighted="highlighted"
      :selected-value="highlighted"
      :filtered-count="filteredCount"
    />
    <input v-for="(inp, idx) in hiddenInputs" :key="idx" v-bind="inp">
  </component>
</template>

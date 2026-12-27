<script lang="ts">
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { Direction } from '../../../utilities/config-provider';
import type { ComboboxAcceptableValue, ComboboxFilterFunction } from '../composables/filter';
import type { ComboboxHighlightPayload, ComboboxOptionInput } from '../composables/useCombobox';

export type ComboboxModelValue<V, M extends boolean> = M extends true ? V[] : V;

/**
 * Headless root of an autocomplete / searchable combobox: owns `open`,
 * `searchTerm`, single/multiple `v-model` selection with `by` equality,
 * accent-insensitive or custom `filterFunction`, `aria-activedescendant`
 * highlight state, `usePopper` positioning context, and native `<form>`
 * multi-value submission & `reset`.
 */
export interface ComboboxRootProps<V = ComboboxAcceptableValue, M extends boolean = false> {
  /** Controlled selected value (`v-model`): `V`, or `V[]` when `multiple` is true. */
  modelValue?: ComboboxModelValue<V, M>;
  /** Initial uncontrolled selected value. */
  defaultValue?: ComboboxModelValue<V, M>;
  /** Allow selecting multiple options (`modelValue` becomes `V[]`). @default false */
  multiple?: M;
  /** Value comparator: property key or `(a, b) => boolean`. @default deep equality */
  by?: SelectionBy<V>;
  /** `'replace'` or `'toggle'`. Defaults to `'toggle'` when `multiple` is true, else `'replace'`. */
  selectionBehavior?: SelectionBehavior;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  /** Initial uncontrolled open state. @default false */
  defaultOpen?: boolean;
  /** Controlled search query (`v-model:search-term`). */
  searchTerm?: string;
  /** Initial uncontrolled search query. @default '' */
  defaultSearchTerm?: string;
  /** Reset the search term when closing or blurring the input. @default true */
  resetSearchTermOnBlur?: boolean;
  /** Reset the search term when selecting an option in single mode. @default true */
  resetSearchTermOnSelect?: boolean;
  /** Also clear `modelValue` (`undefined` or `[]`) when `ComboboxCancel` clears the search. @default false */
  resetModelValueOnClear?: boolean;
  /** Open the popup when `ComboboxInput` receives focus. @default false */
  openOnFocus?: boolean;
  /** Open the popup when `ComboboxInput` is clicked. @default false */
  openOnClick?: boolean;
  /** Highlight options on pointer hover. @default true */
  highlightOnHover?: boolean;
  /** Wrap keyboard navigation at the ends of the option list. @default true */
  loop?: boolean;
  /** Skip built-in filtering (for external/server-side filtering). @default false */
  ignoreFilter?: boolean;
  /** Custom filter overriding the default accent-insensitive substring matcher. */
  filterFunction?: ComboboxFilterFunction;
  /** Format the committed `modelValue` into the input's display string. */
  displayValue?: (value: V | V[] | undefined) => string;
  /** Known options so SSR, `<form>`, and the agent bridge know labels while closed. */
  items?: ReadonlyArray<ComboboxOptionInput<V>>;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: Direction;
  /** Disable the entire combobox. @default false */
  disabled?: boolean;
  /** Mark required for ARIA and native `<form>` validation. @default false */
  required?: boolean;
  /** Native `<form>` field name (renders one hidden `<input>` per selected value). */
  name?: string;
  /** External `<form>` id to associate hidden inputs with. */
  form?: string;
  /** Base id for generated ARIA element ids. */
  id?: string;
}

export interface ComboboxRootEmits<V = ComboboxAcceptableValue, M extends boolean = false> {
  'update:modelValue': [value: M extends true ? V[] : V | undefined];
  'update:open': [open: boolean];
  'update:searchTerm': [term: string];
  /** Fired whenever the highlighted (`aria-activedescendant`) option changes. */
  highlight: [payload: ComboboxHighlightPayload<V> | undefined];
}
</script>

<script setup lang="ts" generic="V = ComboboxAcceptableValue, M extends boolean = false">
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideComboboxContext } from '../composables/context';
import { useCombobox } from '../composables/useCombobox';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<ComboboxRootProps<V, M>>(), {
  modelValue: undefined,
  multiple: undefined,
  open: undefined,
  defaultOpen: undefined,
  searchTerm: undefined,
  resetSearchTermOnBlur: undefined,
  resetSearchTermOnSelect: undefined,
  resetModelValueOnClear: undefined,
  openOnFocus: undefined,
  openOnClick: undefined,
  highlightOnHover: undefined,
  loop: undefined,
  ignoreFilter: undefined,
  disabled: undefined,
  required: undefined,
});

const emit = defineEmits<ComboboxRootEmits<V, M>>();

const isMultiple = () => props.multiple === true || (props.multiple as unknown) === '';

const api = useCombobox<V>({
  modelValue: () => props.modelValue as V | V[] | undefined,
  defaultValue: props.defaultValue as V | V[] | undefined,
  multiple: isMultiple,
  by: props.by,
  selectionBehavior: () => props.selectionBehavior,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  searchTerm: () => props.searchTerm,
  defaultSearchTerm: props.defaultSearchTerm,
  resetSearchTermOnBlur: () => props.resetSearchTermOnBlur,
  resetSearchTermOnSelect: () => props.resetSearchTermOnSelect,
  resetModelValueOnClear: () => props.resetModelValueOnClear,
  openOnFocus: () => props.openOnFocus,
  openOnClick: () => props.openOnClick,
  highlightOnHover: () => props.highlightOnHover,
  loop: () => props.loop,
  ignoreFilter: () => props.ignoreFilter,
  filterFunction: props.filterFunction,
  displayValue: props.displayValue,
  items: () => props.items,
  dir: () => props.dir,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  onChange: val => emit('update:modelValue', val as never),
  onOpenChange: next => emit('update:open', next),
  onSearchChange: next => emit('update:searchTerm', next),
  onHighlight: payload => emit('highlight', payload),
});

provideComboboxContext(api as never);
providePopperContext(api.popper);

defineExpose({
  value: api.value,
  open: api.open,
  searchTerm: api.searchTerm,
  filterState: api.filterState,
  highlightFirstItem: api.highlightFirstItem,
  highlightItemById: api.highlightItemById,
  highlightSelectedOrFirst: api.highlightSelectedOrFirst,
  getVisibleItemElements: api.getVisibleItemElements,
  clear: api.clear,
});

const {
  value: currentVal,
  open: isOpen,
  searchTerm: currentSearch,
  name: fieldName,
  form: fieldForm,
  disabled: isDisabled,
  hasFormControl,
  hiddenInputs,
  needsRequiredValidation,
  parts: { validationInput },
} = api;
</script>

<template>
  <slot
    :open="isOpen"
    :value="currentVal"
    :model-value="currentVal"
    :search-term="currentSearch"
  />
  <template v-if="hasFormControl">
    <input
      v-for="(serialized, idx) in hiddenInputs"
      :key="`${idx}:${serialized}`"
      type="hidden"
      :name="fieldName"
      :form="fieldForm"
      :value="serialized"
      :disabled="isDisabled || undefined"
      aria-hidden="true"
      tabindex="-1"
      :style="HIDDEN_STYLE"
    >
    <input
      v-if="needsRequiredValidation"
      v-bind="validationInput"
      :ref="validationInput.ref"
    >
  </template>
</template>

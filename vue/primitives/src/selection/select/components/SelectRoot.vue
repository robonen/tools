<script lang="ts">
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { Direction } from '../../../utilities/config-provider';
import type { SelectAcceptableValue, SelectOptionInput } from '../composables/useSelect';

export type SelectModelValue<V, M extends boolean> = M extends true ? V[] : V;

/**
 * Headless root of a custom `<select>` replacement: owns `open` state,
 * single/multiple `v-model` selection with `by` equality, SSR-safe option label
 * resolution (`items` / `displayValue`), and optional hidden native `<select>`
 * form submission & autofill.
 */
export interface SelectRootProps<V = SelectAcceptableValue, M extends boolean = false> {
  /** Controlled selected value (`v-model`): a value, or `V[]` when `multiple` is true. */
  modelValue?: SelectModelValue<V, M>;
  /** Initial uncontrolled value. */
  defaultValue?: SelectModelValue<V, M>;
  /** Allow selecting multiple options (`modelValue` becomes `V[]`). @default false */
  multiple?: M;
  /** Compare values by property key or comparator. @default deep equality */
  by?: SelectionBy<V>;
  /** `'replace'` or `'toggle'`. Defaults to `'toggle'` when `multiple` is true, else `'replace'`. */
  selectionBehavior?: SelectionBehavior;
  /** Controlled open state (`v-model:open`). */
  open?: boolean;
  /** Initial uncontrolled open state. @default false */
  defaultOpen?: boolean;
  /** Trap focus, block outside pointer events, and isolate background while open. @default true */
  modal?: boolean;
  /** Known options so `SelectValue`, closed-trigger typeahead, `<form>`, and the agent bridge know labels while closed and on SSR. */
  items?: ReadonlyArray<SelectOptionInput<V>>;
  /** Custom formatter turning a selected value into its visible label. */
  displayValue?: (value: V) => string;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: Direction;
  /** Disable the entire select. @default false */
  disabled?: boolean;
  /** Mark required for ARIA and native `<form>` validation. @default false */
  required?: boolean;
  /** Native `<form>` field name; renders an inert hidden `<select>` when set. */
  name?: string;
  /** External `<form>` id to associate the hidden `<select>` with. */
  form?: string;
  /** Native `autocomplete` forwarded to the hidden `<select>`. */
  autocomplete?: string;
  /** Base id for generated ARIA element ids. */
  id?: string;
}

export interface SelectRootEmits<V = SelectAcceptableValue, M extends boolean = false> {
  'update:modelValue': [value: M extends true ? V[] : V | undefined];
  'update:open': [open: boolean];
}
</script>

<script setup lang="ts" generic="V = SelectAcceptableValue, M extends boolean = false">
import { providePopperContext } from '../../../overlays/popper/composables/context';
import { provideSelectContext } from '../composables/context';
import { useSelect } from '../composables/useSelect';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<SelectRootProps<V, M>>(), {
  modelValue: undefined,
  multiple: undefined,
  open: undefined,
  defaultOpen: undefined,
  modal: undefined,
  disabled: undefined,
  required: undefined,
});

const emit = defineEmits<SelectRootEmits<V, M>>();

const isMultiple = () => props.multiple === true || (props.multiple as unknown) === '';

const api = useSelect<V>({
  modelValue: () => props.modelValue as V | V[] | undefined,
  defaultValue: props.defaultValue as V | V[] | undefined,
  multiple: isMultiple,
  by: props.by,
  selectionBehavior: () => props.selectionBehavior,
  open: () => props.open,
  defaultOpen: () => props.defaultOpen,
  modal: () => props.modal,
  items: () => props.items,
  displayValue: props.displayValue,
  dir: () => props.dir,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  autocomplete: () => props.autocomplete,
  id: () => props.id,
  onChange: val => emit('update:modelValue', val as never),
  onOpenChange: next => emit('update:open', next),
});

provideSelectContext(api as never);
providePopperContext(api.popper);

defineExpose({
  value: api.value,
  open: api.open,
  selectedLabels: api.selectedLabels,
  setOpen: api.setOpen,
  select: api.select,
});

const { value: currentVal, open: isOpen, multiple: isMulti, hasFormControl, formOptions, parts: { nativeSelect } } = api;
</script>

<template>
  <slot :open="isOpen" :value="currentVal" :model-value="currentVal" />
  <select v-if="hasFormControl" v-bind="nativeSelect" :ref="nativeSelect.ref">
    <option v-if="!isMulti" value="" :selected="formOptions.every(o => !o.selected)" />
    <option
      v-for="opt in formOptions"
      :key="opt.serialized"
      :value="opt.serialized"
      :selected="opt.selected"
      :disabled="opt.disabled || undefined"
    >
      {{ opt.label }}
    </option>
  </select>
</template>

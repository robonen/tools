<script lang="ts">
import type { Component } from 'vue';
import type { SelectionBy } from '../../../core/behaviors/useListSelection';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ToggleGroupModel } from '../../../forms/toggle-group';

/**
 * A toggle group embedded inside a `ToolbarRoot`: inherits the toolbar's
 * orientation, reading direction, and disabled state while turning off its own
 * roving focus so the toolbar owns arrow-key navigation across all items.
 */
export interface ToolbarToggleGroupProps<V = unknown, M extends boolean = false> extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** The controlled selection (`v-model`): a value, or an array with `multiple`. */
  modelValue?: ToggleGroupModel<V, M>;
  /** Initial selection while uncontrolled, and the one a form reset restores. */
  defaultValue?: ToggleGroupModel<V, M>;
  /** Several items can be on at once. */
  multiple?: M;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** Disables every item in the toggle group. */
  disabled?: boolean;
  /** At least one item must be on for the form to be valid. */
  required?: boolean;
  /** Form field name of every item in the group. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
}

export interface ToolbarToggleGroupEmits<V = unknown, M extends boolean = false> {
  'update:modelValue': [value: M extends true ? V[] : V | undefined];
}
</script>

<script setup lang="ts" generic="V = unknown, M extends boolean = false">
import { TemplateMerge } from '../../../core/parts';
import { provideToggleGroupContext } from '../../../forms/toggle-group/composables/context';
import { injectToolbarContext } from '../composables/context';
import { useToolbarToggleGroup } from '../composables/useToolbarToggleGroup';

const props = withDefaults(defineProps<ToolbarToggleGroupProps<V, M>>(), {
  as: 'div',
  modelValue: undefined,
  multiple: undefined,
  disabled: undefined,
  required: undefined,
});
const emit = defineEmits<ToolbarToggleGroupEmits<V, M>>();

const api = useToolbarToggleGroup<V>({
  toolbar: injectToolbarContext(),
  modelValue: () => props.modelValue as V | V[] | undefined,
  defaultValue: props.defaultValue as V | V[] | undefined,
  multiple: () => props.multiple === true || (props.multiple as unknown) === '',
  by: props.by,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  onChange: value => emit('update:modelValue', value as never),
});

provideToggleGroupContext(api as never);
defineExpose({ $el: api.element, element: api.element });

const { value, parts: { root } } = api;

defineSlots<{
  default?: (props: { props: typeof root.value; value: typeof value.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :value="value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { CheckboxGroupBy } from '../composables/useCheckboxGroup';

/**
 * A set of checkboxes behind one array of values (`role="group"`). Each
 * nested `CheckboxRoot` is checked while its `value` is in the array, and
 * toggling adds or removes it. A `CheckboxRoot` with `parent` checks all of
 * `allValues` and is indeterminate while only some are checked. With a `name`,
 * every checked checkbox submits its value under it, like native checkboxes;
 * `required` asks for at least one. Name the group with `aria-label` or
 * `aria-labelledby`.
 */
export interface CheckboxGroupRootProps<V = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled selection (`v-model`). */
  modelValue?: V[];
  /** Initial selection while uncontrolled, and the one a form reset restores. @default [] */
  defaultValue?: V[];
  /** Every value of the group, for a `parent` checkbox. */
  allValues?: V[];
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: CheckboxGroupBy<V>;
  /** Disables every checkbox of the group. */
  disabled?: boolean;
  /** At least one checkbox must be checked for the form to be valid. */
  required?: boolean;
  /** Form field name of every checkbox in the group. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** One tab stop for the group, with arrow keys between the checkboxes (off by default, per WAI-ARIA). */
  rovingFocus?: boolean;
  /** Which arrow keys move focus with `rovingFocus`. @default 'both' */
  orientation?: 'horizontal' | 'vertical' | 'both';
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Wrap arrow navigation at the ends. @default true */
  loop?: boolean;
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
import { TemplateMerge } from '../../../core/parts';
import { provideCheckboxGroupContext } from '../composables/context';
import { useCheckboxGroup } from '../composables/useCheckboxGroup';


const props = withDefaults(defineProps<CheckboxGroupRootProps<V>>(), {
  modelValue: undefined,
  disabled: undefined,
  required: undefined,
  rovingFocus: undefined,
  loop: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: V[]] }>();

const api = useCheckboxGroup<V>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  allValues: () => props.allValues,
  by: props.by,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  rovingFocus: () => props.rovingFocus,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  onChange: value => emit('update:modelValue', value),
});

provideCheckboxGroupContext(api as never);
defineExpose({ element: api.element });

const { root } = api.parts;
const { value } = api;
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

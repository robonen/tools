<script lang="ts">
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { CheckboxAction } from '../composables/useCheckbox';

/**
 * A control that is checked, unchecked or indeterminate (WAI-ARIA
 * `checkbox`). Renders a `<button role="checkbox">` with `data-state`
 * (`checked`/`unchecked`/`indeterminate`) and `data-disabled` for styling. The
 * value is generic: booleans by default, or any `truthy`/`falsy` pair, and
 * `'indeterminate'` for the mixed state. Works uncontrolled (`defaultValue`)
 * or with `v-model`, and takes part in forms through a hidden input when it
 * has a `name` (`form.reset()` restores `defaultValue`).
 *
 * Inside a `CheckboxGroupRoot` it is checked while its `value` is in the
 * group's array; with `parent` it checks all of the group's `allValues` and is
 * indeterminate while only some are checked.
 *
 * Use `as="template"` with the slot's `props` to render your own element:
 * `<CheckboxRoot as="template" v-slot="{ props }"><MyButton v-bind="props" :ref="props.ref" /></CheckboxRoot>`.
 */
export interface CheckboxRootProps<T = boolean> {
  /** The controlled value (`v-model`). Ignored inside a group. */
  modelValue?: T | 'indeterminate';
  /** Value of the checked state. @default true */
  truthy?: T;
  /** Value of the unchecked state. @default false */
  falsy?: T;
  /** Initial value while uncontrolled, and the value a form reset restores. @default falsy */
  defaultValue?: T | 'indeterminate';
  disabled?: boolean;
  /** Marks the checkbox required (`aria-required`, native form validation). */
  required?: boolean;
  /** Form field name; with it, a hidden input submits `value` while checked. Inside a group, the group's name is used. */
  name?: string;
  /** Inside a group: the value it adds to the group's array. Otherwise: what the form submits while checked. @default the serialized `truthy` */
  value?: unknown;
  /** Inside a group: check and uncheck all of the group's `allValues` ("select all"). */
  parent?: boolean;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The root's id; a `<label for>` with it names and toggles the checkbox. */
  id?: string;
  /** Extra key bindings (Space toggles; Enter does nothing unless bound); `null` removes one. */
  keymap?: Keymap<CheckboxAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = boolean">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCheckboxGroupContext, provideCheckboxContext } from '../composables/context';
import { useCheckbox } from '../composables/useCheckbox';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxRootProps<T>>(), {
  modelValue: undefined,
  disabled: undefined,
  required: undefined,
  parent: undefined,
  as: 'button',
});

const emit = defineEmits<{ 'update:modelValue': [value: T | 'indeterminate'] }>();

// The model lives in useCheckbox (useControllable): the prop controls it, the
// emit reports changes. No defineModel, which would keep a second local copy.
const api = useCheckbox<T>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  truthy: () => props.truthy as T,
  falsy: () => props.falsy as T,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  value: () => props.value,
  parent: () => props.parent,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  group: injectCheckboxGroupContext(null),
  nativeButton: () => props.as === 'button' || props.as === 'template',
  onChange: value => emit('update:modelValue', value),
});

provideCheckboxContext(api as never);
defineExpose({ element: api.element });

const { root, input } = api.parts;
const { state } = api;
</script>

<template>
  <!-- One root element in every mode but "template", so a parent's scoped styles reach it.
       The form input is inert inside the root; next to it for your own element. -->
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :state="state" :value="api.value.value" />
    </TemplateMerge>
    <input v-if="api.hasInput()" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="mergeProps(root, $attrs)" :ref="root.ref">
    <slot :state="state" :value="api.value.value" />
    <input v-if="api.hasInput()" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="mergeProps(root, $attrs)" :ref="root.ref">
    <slot :state="state" :value="api.value.value" />
    <input v-if="api.hasInput()" v-bind="input" :ref="input.ref">
  </component>
</template>

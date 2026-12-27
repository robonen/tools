<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { SwitchAction } from '../composables/useSwitch';

/**
 * A control that toggles between an on and off state, like a physical switch
 * (WAI-ARIA `switch`). Renders a `<button role="switch">` with `data-state`
 * (`checked`/`unchecked`) and `data-disabled` for styling. The value is
 * generic: booleans by default, or any `truthy`/`falsy` pair. Works
 * uncontrolled (`defaultValue`) or with `v-model`, and takes part in forms
 * through a hidden input when it has a `name` (`form.reset()` restores
 * `defaultValue`). An associated `<label for>` names it and toggles it.
 *
 * Use `as="template"` with the slot's `props` to render your own element:
 * `<SwitchRoot as="template" v-slot="{ props }"><MyButton v-bind="props" :ref="props.ref" /></SwitchRoot>`.
 */
export interface SwitchRootProps<T = boolean> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled value (`v-model`). */
  modelValue?: T;
  /** Value of the "on" state. @default true */
  truthy?: T;
  /** Value of the "off" state. @default false */
  falsy?: T;
  /** Initial value while uncontrolled, and the value a form reset restores. @default falsy */
  defaultValue?: T;
  disabled?: boolean;
  /** Marks the switch required (`aria-required`, native form validation). */
  required?: boolean;
  /** Form field name; with it, a hidden input submits the value. */
  name?: string;
  /** What the form submits while on. @default the serialized `truthy` */
  value?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The root's id; a `<label for>` with it names and toggles the switch. */
  id?: string;
  /** Extra key bindings for a non-button root; `null` removes one. */
  keymap?: Keymap<SwitchAction>;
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
import { TemplateMerge } from '../../../core/parts';
import { provideSwitchContext } from '../composables/context';
import { useSwitch } from '../composables/useSwitch';


const props = withDefaults(defineProps<SwitchRootProps<T>>(), {
  modelValue: undefined,
  disabled: undefined,
  required: undefined,
  as: 'button',
});

const emit = defineEmits<{ 'update:modelValue': [value: T] }>();

// The model lives in useSwitch (useControllable): the prop controls it, the
// emit reports changes. No defineModel, which would keep a second local copy.
const api = useSwitch<T>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  truthy: () => props.truthy as T,
  falsy: () => props.falsy as T,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  value: () => props.value,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  nativeButton: () => props.as === 'button' || props.as === 'template',
  onChange: value => emit('update:modelValue', value),
});

provideSwitchContext(api as never);
defineExpose({ element: api.element });

const { root, input } = api.parts;
const { checked, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :checked="checked" :value="api.value.value" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :value="api.value.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :value="api.value.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>

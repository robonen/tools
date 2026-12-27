<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RadioAction } from '../composables/useRadio';

/**
 * A radio button on its own, outside a `RadioGroupRoot`: a `<button
 * role="radio">` with its own checked state (`v-model` or `defaultValue`). A
 * click or Space checks it, nothing unchecks it but code. With a `name` it
 * submits `value` while checked; a form reset restores `defaultValue`. Put a
 * `RadioGroupIndicator` inside for the dot. For a set of options, use
 * `RadioGroupRoot` with `RadioGroupItem`s.
 */
export interface RadioProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled checked state (`v-model`). */
  modelValue?: boolean;
  /** Initial state while uncontrolled, and the one a form reset restores. @default false */
  defaultValue?: boolean;
  disabled?: boolean;
  /** Marks the radio required for native form validation. */
  required?: boolean;
  /** Form field name; with it, a hidden input submits `value` while checked. */
  name?: string;
  /** What the form submits while checked (serialized). @default 'on' */
  value?: unknown;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The root's id; a `<label for>` with it names and checks the radio. */
  id?: string;
  /** Extra key bindings (Space checks; Enter does nothing unless bound); `null` removes one. */
  keymap?: Keymap<RadioAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideRadioContext } from '../composables/context';
import { useRadio } from '../composables/useRadio';

const props = withDefaults(defineProps<RadioProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  disabled: undefined,
  required: undefined,
  as: 'button',
});

const emit = defineEmits<{ 'update:modelValue': [checked: boolean] }>();

const api = useRadio({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  value: () => props.value,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  nativeButton: () => props.as === 'button' || props.as === 'template',
  onChange: checked => emit('update:modelValue', checked),
});

provideRadioContext(api);
defineExpose({ element: api.element });

const { root, input } = api.parts;
const { checked, state, disabled: isDisabled, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :checked="checked" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>

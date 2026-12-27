<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { ToggleAction } from '../composables/useToggle';

/**
 * A two-state button that is pressed on or off, like bold in a text toolbar
 * (WAI-ARIA toggle button). Renders a `<button aria-pressed>` with
 * `data-state` (`on`/`off`) and `data-disabled` for styling. Works
 * uncontrolled (`defaultValue`) or with `v-model`, and takes part in forms
 * through a hidden input when it has a `name` (`form.reset()` restores
 * `defaultValue`). For a set of related toggles use `ToggleGroupRoot`.
 *
 * Use `as="template"` with the slot's `props` to render your own element:
 * `<Toggle as="template" v-slot="{ props }"><MyButton v-bind="props" :ref="props.ref" /></Toggle>`.
 */
export interface ToggleProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Whether it is on (`v-model`). */
  modelValue?: boolean;
  /** Initial state while uncontrolled, and the one a form reset restores. @default false */
  defaultValue?: boolean;
  disabled?: boolean;
  /** Marks the toggle required for native form validation. */
  required?: boolean;
  /** Form field name; with it, a hidden input submits `value` while the toggle is on. */
  name?: string;
  /** What the form submits while on. @default 'on' */
  value?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The root's id. */
  id?: string;
  /** Extra key bindings for a non-button root; `null` removes one. */
  keymap?: Keymap<ToggleAction>;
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
import { useToggle } from '../composables/useToggle';

const props = withDefaults(defineProps<ToggleProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  disabled: undefined,
  required: undefined,
  as: 'button',
});

const emit = defineEmits<{ 'update:modelValue': [pressed: boolean] }>();

// The model lives in useToggle (useControllable): the prop controls it, the
// emit reports changes. No defineModel, which would keep a second local copy.
const api = useToggle({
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
  onChange: pressed => emit('update:modelValue', pressed),
});

defineExpose({ element: api.element });

const { root, input } = api.parts;
const { pressed, state, disabled: isDisabled, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <button v-else-if="as === 'button'" v-bind="root" :ref="root.ref">
    <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </button>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :pressed="pressed" :state="state" :disabled="isDisabled" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>

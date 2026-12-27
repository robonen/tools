<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBy } from '../../../core/behaviors/useListSelection';
import type { RadioGroupOrientation } from '../composables/useRadioGroup';

/**
 * A set of options where one is checked (WAI-ARIA `radiogroup`), like a plan
 * or a shipping method. Holds the value (`v-model` or `defaultValue`) of any
 * type, compared with `by` (deep equality by default), and gives its
 * `RadioGroupItem`s one tab stop: arrow keys move focus and check the option
 * they reach, Home/End and PageUp/PageDown jump to the ends. With a `name`,
 * the checked item submits its value under it; `required` asks for one, and a
 * form reset restores `defaultValue`. Name the group with `aria-label` or
 * `aria-labelledby`.
 */
export interface RadioGroupRootProps<V = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled value (`v-model`). */
  modelValue?: V;
  /** Initial value while uncontrolled, and the one a form reset restores. */
  defaultValue?: V;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** Disables every item. */
  disabled?: boolean;
  /** An item must be checked for the form to be valid. */
  required?: boolean;
  /** Form field name of every item in the group. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** Limits arrow keys to one axis (and sets `aria-orientation`). @default both axes */
  orientation?: RadioGroupOrientation;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Wrap arrow navigation at the ends. @default true */
  loop?: boolean;
  /** Extra key bindings for moving focus; `null` removes one. */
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
import { TemplateMerge } from '../../../core/parts';
import { provideRadioGroupContext } from '../composables/context';
import { useRadioGroup } from '../composables/useRadioGroup';

const props = withDefaults(defineProps<RadioGroupRootProps<V>>(), {
  modelValue: undefined,
  disabled: undefined,
  required: undefined,
  loop: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: V | undefined] }>();

const api = useRadioGroup<V>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  by: props.by,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideRadioGroupContext(api as never);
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

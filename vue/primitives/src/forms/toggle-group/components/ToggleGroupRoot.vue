<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBy } from '../../../core/behaviors/useListSelection';
import type { ToggleGroupOrientation } from '../composables/useToggleGroup';

/** The model of a toggle group: a value, or an array of them with `multiple`. */
export type ToggleGroupModel<V, M extends boolean> = M extends true ? V[] : V;

/**
 * A set of toggle buttons behind one selection, like text formatting or
 * alignment. With `multiple` the model is an array and several items can be
 * on (`role="group"`, items with `aria-pressed`); without it the group is a
 * `radiogroup` where one item or none is on, and pressing the one that is on
 * turns it off. Values are compared with `by` (deep equality by default). One
 * tab stop with arrow keys between the items (`rovingFocus`); a toolbar turns
 * it off and moves focus itself. With a `name`, every item that is on submits
 * its value under it; `required` asks for at least one. Name the group with
 * `aria-label` or `aria-labelledby`.
 */
export interface ToggleGroupRootProps<V = unknown, M extends boolean = false> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled selection (`v-model`): a value, or an array with `multiple`. */
  modelValue?: ToggleGroupModel<V, M>;
  /** Initial selection while uncontrolled, and the one a form reset restores. */
  defaultValue?: ToggleGroupModel<V, M>;
  /** Several items can be on at once. */
  multiple?: M;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** Disables every item. */
  disabled?: boolean;
  /** At least one item must be on for the form to be valid. */
  required?: boolean;
  /** Form field name of every item in the group. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** One tab stop with arrow keys between the items. @default true */
  rovingFocus?: boolean;
  /** Which arrow keys move focus. @default 'horizontal' */
  orientation?: ToggleGroupOrientation;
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

<script setup lang="ts" generic="V = unknown, M extends boolean = false">
import { TemplateMerge } from '../../../core/parts';
import { provideToggleGroupContext } from '../composables/context';
import { useToggleGroup } from '../composables/useToggleGroup';

const props = withDefaults(defineProps<ToggleGroupRootProps<V, M>>(), {
  modelValue: undefined,
  multiple: undefined,
  disabled: undefined,
  required: undefined,
  rovingFocus: undefined,
  loop: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: M extends true ? V[] : V | undefined] }>();

const api = useToggleGroup<V>({
  modelValue: () => props.modelValue as V | V[] | undefined,
  defaultValue: props.defaultValue as V | V[] | undefined,
  multiple: () => props.multiple === true || (props.multiple as unknown) === '',
  by: props.by,
  disabled: () => props.disabled,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  rovingFocus: () => props.rovingFocus,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value as never),
});

provideToggleGroupContext(api as never);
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

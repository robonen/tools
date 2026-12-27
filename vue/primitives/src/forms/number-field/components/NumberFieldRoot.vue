<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { NumberFieldAction } from '../composables/useNumberField';

/**
 * A number input with stepper buttons, like a quantity. Holds the value
 * (`v-model` or `defaultValue`, `null` when empty), clamps it to `min`/`max`
 * and snaps it to `step` when typing is committed (Enter or blur), and
 * formats it with `formatOptions` and the locale. Contains a
 * `NumberFieldInput` and optional `NumberFieldIncrement` and
 * `NumberFieldDecrement` buttons. With a `name`, a hidden input submits the
 * plain number.
 */
export interface NumberFieldRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled value (`v-model`), `null` when empty. */
  modelValue?: number | null;
  /** Initial value while uncontrolled, and the one a form reset restores. @default null */
  defaultValue?: number | null;
  min?: number;
  max?: number;
  /** @default 1 */
  step?: number;
  /** Snap committed values to the step grid; when `false` they are only clamped. @default true */
  stepSnapping?: boolean;
  /** How many steps PageUp/PageDown and Shift+Arrow take. @default 10 */
  largeStep?: number;
  disabled?: boolean;
  readonly?: boolean;
  /** An empty field makes the form invalid. */
  required?: boolean;
  /** Form field name; a hidden input submits the plain number. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The input's id. */
  id?: string;
  /** `Intl.NumberFormat` options for the shown text (currency, percent, grouping). */
  formatOptions?: Intl.NumberFormatOptions;
  /** @default the `ConfigProvider` locale, else `'en'` */
  locale?: string;
  /** Scrolling over the focused input does not change the value. */
  disableWheelChange?: boolean;
  /** Scrolling down increases instead of decreasing. */
  invertWheelChange?: boolean;
  /** The stepper buttons move focus to the input. @default true */
  focusOnChange?: boolean;
  /** Extra key bindings for the input; `null` removes one. */
  keymap?: Keymap<NumberFieldAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideNumberFieldContext } from '../composables/context';
import { useNumberField } from '../composables/useNumberField';

const props = withDefaults(defineProps<NumberFieldRootProps>(), {
  modelValue: undefined,
  defaultValue: undefined,
  stepSnapping: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  disableWheelChange: undefined,
  invertWheelChange: undefined,
  focusOnChange: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>();

const api = useNumberField({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  min: () => props.min,
  max: () => props.max,
  step: () => props.step,
  stepSnapping: () => props.stepSnapping,
  largeStep: () => props.largeStep,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  formatOptions: () => props.formatOptions,
  locale: () => props.locale,
  disableWheelChange: () => props.disableWheelChange,
  invertWheelChange: () => props.invertWheelChange,
  focusOnChange: () => props.focusOnChange,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideNumberFieldContext(api);
// Plain calls: bound as handlers, they would get the event as change details.
const increment = () => api.increment();
const decrement = () => api.decrement();
const setValue = (value: number | null) => api.setValue(value);

defineExpose({ element: api.element, value: api.value, setValue, increment, decrement });

const { root, hiddenInput } = api.parts;
const { value, textValue, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="value" :text-value="textValue" :increment="increment" :decrement="decrement" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :text-value="textValue" :increment="increment" :decrement="decrement" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :text-value="textValue" :increment="increment" :decrement="decrement" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </component>
</template>

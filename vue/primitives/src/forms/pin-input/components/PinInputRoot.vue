<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { PinInputAction, PinInputType } from '../composables/usePinInput';

/**
 * A code split into cells, one character each: one-time codes, 2FA tokens,
 * PINs. Holds the value (`v-model` or `defaultValue`), a character per cell;
 * render one `PinInputInput` per cell. Emits `complete` with the joined code
 * when the last cell is filled. With a `name`, a hidden input submits the
 * joined code.
 */
export interface PinInputRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled value (`v-model`), a character per cell. */
  modelValue?: string[];
  /** Initial value while uncontrolled, and the one a form reset restores. @default [] */
  defaultValue?: string[];
  /** How many cells. @default 4 */
  length?: number;
  /** `'number'` takes digits only and shows the numeric keyboard. @default 'text' */
  type?: PinInputType;
  /** Hides the characters (password cells). */
  mask?: boolean;
  /** A one-time code: the browser may autofill it, and the cells fill in order. */
  otp?: boolean;
  disabled?: boolean;
  /** Every cell must be filled for the form to be valid. */
  required?: boolean;
  /** The empty cells' placeholder (hidden on the focused one). */
  placeholder?: string;
  /** Reading direction for the arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Form field name; a hidden input submits the joined code. */
  name?: string;
  /** The id of a `<form>` elsewhere on the page. */
  form?: string;
  /** The first cell's id, for a `<label for>`. */
  id?: string;
  /** Extra key bindings for the cells; `null` removes one. */
  keymap?: Keymap<PinInputAction>;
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
import { providePinInputContext } from '../composables/context';
import { usePinInput } from '../composables/usePinInput';

const props = withDefaults(defineProps<PinInputRootProps>(), {
  modelValue: undefined,
  mask: undefined,
  otp: undefined,
  disabled: undefined,
  required: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string[]];
  /** The last empty cell was filled, or a full code changed. */
  complete: [code: string];
}>();

const api = usePinInput({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  length: () => props.length,
  type: () => props.type,
  mask: () => props.mask,
  otp: () => props.otp,
  disabled: () => props.disabled,
  required: () => props.required,
  placeholder: () => props.placeholder,
  dir: () => props.dir,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onComplete: code => emit('complete', code),
});

providePinInputContext(api);

// Plain call: bound as a handler, it would get the event as change details.
const clear = () => api.clear();

defineExpose({ element: api.element, value: api.value, code: api.code, clear, focus: () => api.focusCell(api.nearest(0, 1)) });

const { root, hiddenInput } = api.parts;
const { value, code, isComplete, hasInput } = api;

// One root element in every mode but "template", so a parent's scoped styles reach it. The form
// input is inert inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :value="value" :code="code" :is-complete="isComplete" :clear="clear" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :code="code" :is-complete="isComplete" :clear="clear" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :value="value" :code="code" :is-complete="isComplete" :clear="clear" />
    <input v-if="hasInput" v-bind="hiddenInput" :ref="hiddenInput.ref">
  </component>
</template>

<script lang="ts">
import type { KeymapOverrides, MaskOptionInput, OverwriteMode } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { MaskedInputKeyAction, MaskedInputValueMode } from '../composables/useMaskedInput';

/**
 * Headless masked text input built on `@robonen/vue`'s mask engine.
 * Supports pattern strings, dynamic masks, number/date presets, caret-preserving
 * editing, `masked` or `unmasked` `v-model` binding, and native form submission.
 */
export interface MaskedInputRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Mask template string (e.g. `'+1 (###) ###-####'`), RegExp, or mask options object. */
  mask: MaskOptionInput;
  /** Insert vs overwrite behavior under a collapsed caret. @default 'shift' */
  overwriteMode?: OverwriteMode;
  /** Which view `v-model` binds (`'masked' | 'unmasked'`). @default 'masked' */
  valueMode?: MaskedInputValueMode;
  /** Controlled value (`v-model`). */
  modelValue?: string;
  /** Initial uncontrolled value. @default '' */
  defaultValue?: string;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  invalid?: boolean;
  /** Clear value when pressing Escape. @default false */
  clearOnEscape?: boolean;
  /** Form field name; enables hidden `<input>` submission and `form.reset()`. */
  name?: string;
  /** Associated `<form>` id. */
  form?: string;
  /** Explicit id applied to the input element. */
  id?: string;
  /** Custom keyboard mapping. */
  keymap?: KeymapOverrides<MaskedInputKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideMaskedInputContext } from '../composables/context';
import { useMaskedInput } from '../composables/useMaskedInput';

const props = withDefaults(defineProps<MaskedInputRootProps>(), {
  overwriteMode: undefined,
  valueMode: undefined,
  modelValue: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  clearOnEscape: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: string];
  accept: [payload: { masked: string; unmasked: string; complete: boolean }];
}>();

const api = useMaskedInput({
  mask: () => props.mask,
  overwriteMode: props.overwriteMode,
  valueMode: () => props.valueMode,
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  invalid: () => props.invalid,
  clearOnEscape: () => props.clearOnEscape,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
  onAccept: payload => emit('accept', payload),
});

provideMaskedInputContext(api);
defineExpose({
  element: api.element,
  inputElement: api.inputElement,
  masked: api.masked,
  unmasked: api.unmasked,
  complete: api.complete,
  setValue: api.setValue,
  clear: api.clear,
});

const { root, formInput } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :masked="api.masked.value"
        :unmasked="api.unmasked.value"
        :complete="api.complete.value"
        :is-empty="api.isEmpty.value"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :masked="api.masked.value"
      :unmasked="api.unmasked.value"
      :complete="api.complete.value"
      :is-empty="api.isEmpty.value"
    />
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :masked="api.masked.value"
      :unmasked="api.unmasked.value"
      :complete="api.complete.value"
      :is-empty="api.isEmpty.value"
    />
    <input v-if="hasInput" v-bind="formInput" :ref="formInput.ref">
  </component>
</template>

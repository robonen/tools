<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { DateFieldKeyAction } from '../composables/useDateField';

/**
 * Standalone segmented WAI-ARIA spinbutton date input built on native `Date`
 * and `Intl.DateTimeFormat`, with keyboard stepping, direct digit auto-advance,
 * min/max validation, and `<form>` submission (`YYYY-MM-DD`).
 */
export interface DateFieldRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: Date | null;
  defaultValue?: Date | null;
  placeholder?: Date;
  minValue?: Date | null;
  maxValue?: Date | null;
  locale?: string;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  keymap?: KeymapOverrides<DateFieldKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideDateFieldContext } from '../composables/context';
import { useDateField } from '../composables/useDateField';

const props = withDefaults(defineProps<DateFieldRootProps>(), {
  modelValue: undefined,
  placeholder: undefined,
  minValue: undefined,
  maxValue: undefined,
  locale: undefined,
  dir: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  name: undefined,
  form: undefined,
  id: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: Date | null];
}>();

const api = useDateField({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  placeholder: () => props.placeholder,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  locale: () => props.locale,
  dir: () => props.dir,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  name: () => props.name,
  form: () => props.form,
  id: () => props.id,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideDateFieldContext(api);
defineExpose({
  element: api.element,
  value: api.value,
  formatted: api.formatted,
  setValue: api.setValue,
  clear: api.clear,
});

const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :segments="api.segments.value"
        :value="api.value.value"
        :formatted="api.formatted.value"
        :is-invalid="api.isInvalid.value"
      />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :segments="api.segments.value"
      :value="api.value.value"
      :formatted="api.formatted.value"
      :is-invalid="api.isInvalid.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :segments="api.segments.value"
      :value="api.value.value"
      :formatted="api.formatted.value"
      :is-invalid="api.isInvalid.value"
    />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>

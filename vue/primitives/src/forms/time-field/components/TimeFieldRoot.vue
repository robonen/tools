<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { TimeGranularity, TimeHourCycle, TimeValue } from '../composables/time';
import type { TimeSegmentKeyAction } from '../composables/useTimeField';

/**
 * Segmented WAI-ARIA spinbutton time input built on native `Intl.DateTimeFormat`.
 * Renders localized editable segments (`hour`, `minute`, `second`, `dayPeriod`)
 * with keyboard stepping, direct digit auto-advance, min/max validation, and
 * native `<form>` submission (`HH:mm` / `HH:mm:ss`).
 */
export interface TimeFieldRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled time value (`v-model`). */
  modelValue?: TimeValue | null;
  /** Initial uncontrolled time value. */
  defaultValue?: TimeValue | null;
  /** Base time used when stepping an empty segment. */
  placeholder?: TimeValue;
  /** Minimum valid time. */
  minValue?: TimeValue | null;
  /** Maximum valid time. */
  maxValue?: TimeValue | null;
  /** Visible time precision (`'hour' | 'minute' | 'second'`). @default 'minute' */
  granularity?: TimeGranularity;
  /** Force 12-hour or 24-hour clock; defaults to locale's convention. */
  hourCycle?: TimeHourCycle;
  /** BCP-47 locale (inherits from `ConfigProvider`). */
  locale?: string;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  /** Form field name; enables hidden `<input>` submission and `form.reset()`. */
  name?: string;
  /** Associated `<form>` id. */
  form?: string;
  /** Optional explicit DOM id. */
  id?: string;
  /** Custom keyboard mapping overriding spinbutton defaults. */
  keymap?: KeymapOverrides<TimeSegmentKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideTimeFieldContext } from '../composables/context';
import { useTimeField } from '../composables/useTimeField';

const props = withDefaults(defineProps<TimeFieldRootProps>(), {
  modelValue: undefined,
  placeholder: undefined,
  minValue: undefined,
  maxValue: undefined,
  granularity: undefined,
  hourCycle: undefined,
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
  'update:modelValue': [value: TimeValue | null];
}>();

const api = useTimeField({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  placeholder: () => props.placeholder,
  minValue: () => props.minValue,
  maxValue: () => props.maxValue,
  granularity: () => props.granularity,
  hourCycle: () => props.hourCycle,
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

provideTimeFieldContext(api);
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

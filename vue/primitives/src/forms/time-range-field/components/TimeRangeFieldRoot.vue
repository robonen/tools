<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { TimeGranularity, TimeHourCycle, TimeValue } from '../../time-field/composables/time';
import type { TimeRangeValue } from '../composables/useTimeRangeField';

/** Paired start/end segmented time range input built on `useTimeField`. */
export interface TimeRangeFieldRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  modelValue?: TimeRangeValue | null;
  defaultValue?: TimeRangeValue | null;
  minValue?: TimeValue | null;
  maxValue?: TimeValue | null;
  granularity?: TimeGranularity;
  hourCycle?: TimeHourCycle;
  locale?: string;
  dir?: Direction;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  name?: string;
  form?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideTimeRangeFieldContext } from '../composables/context';
import { useTimeRangeField } from '../composables/useTimeRangeField';

const props = withDefaults(defineProps<TimeRangeFieldRootProps>(), {
  modelValue: undefined,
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
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [value: TimeRangeValue];
}>();

const api = useTimeRangeField({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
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
  onChange: value => emit('update:modelValue', value),
});

provideTimeRangeFieldContext(api);
defineExpose({ element: api.element, value: api.value, formatted: api.formatted, setValue: api.setValue });
const { root, input } = api.parts;
const { hasInput } = api;
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot :props="root" :segments="api.segments.value" :value="api.value.value" :is-invalid="api.isInvalid.value" />
    </TemplateMerge>
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </template>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :segments="api.segments.value" :value="api.value.value" :is-invalid="api.isInvalid.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :segments="api.segments.value" :value="api.value.value" :is-invalid="api.isInvalid.value" />
    <input v-if="hasInput" v-bind="input" :ref="input.ref">
  </component>
</template>

<script lang="ts">
import type { FieldValidator, StandardSchemaV1, ValidationTrigger } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Accessible form field wrapper auto-wiring `label`, `control`, `description`, and `error` ARIA links. */
export interface FieldRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  name?: string;
  initialValue?: unknown;
  validate?: FieldValidator<unknown>;
  schema?: StandardSchemaV1;
  validateOn?: ValidationTrigger;
  disabled?: boolean;
  readonly?: boolean;
  required?: boolean;
  error?: string;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideFieldContext } from '../composables/context';
import { useField } from '../composables/useField';

const props = withDefaults(defineProps<FieldRootProps>(), {
  name: undefined,
  initialValue: undefined,
  validate: undefined,
  schema: undefined,
  validateOn: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  error: undefined,
  id: undefined,
  as: 'div',
});

const api = useField({
  name: props.name !== undefined ? () => props.name : undefined,
  initialValue: props.initialValue,
  validate: props.validate,
  schema: props.schema,
  validateOn: props.validateOn,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  required: () => props.required,
  error: () => props.error,
  id: () => props.id,
});

provideFieldContext(api);
defineExpose({
  element: api.element,
  controlId: api.controlId,
  invalid: api.invalid,
  errorMessage: api.errorMessage,
});
const { root, control } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :control="control" :invalid="api.invalid.value" :error-message="api.errorMessage.value" :field="api.field" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :control="control" :invalid="api.invalid.value" :error-message="api.errorMessage.value" :field="api.field" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :control="control" :invalid="api.invalid.value" :error-message="api.errorMessage.value" :field="api.field" />
  </component>
</template>

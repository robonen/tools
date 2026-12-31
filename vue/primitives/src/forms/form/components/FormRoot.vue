<script lang="ts">
import type { FormResolver, StandardSchemaV1, ValidationTrigger } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Headless `<form>` container backed by `@robonen/vue`'s `useForm` (Standard Schema + focus-first-invalid). */
export interface FormRootProps<TValues extends Record<string, unknown> = Record<string, unknown>>
  extends /* @vue-ignore */ PrimitiveAttributes {
  initialValues?: TValues;
  schema?: StandardSchemaV1<unknown, TValues>;
  resolver?: FormResolver<TValues>;
  validateOn?: ValidationTrigger;
  validateOnMount?: boolean;
  novalidate?: boolean;
  focusFirstInvalid?: boolean;
  disabled?: boolean;
  id?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="TValues extends Record<string, unknown> = Record<string, unknown>">
import { TemplateMerge } from '../../../core/parts';
import { provideFormPrimitiveContext } from '../composables/context';
import { useForm } from '../composables/useForm';

const props = withDefaults(defineProps<FormRootProps<TValues>>(), {
  initialValues: undefined,
  schema: undefined,
  resolver: undefined,
  validateOn: undefined,
  validateOnMount: undefined,
  novalidate: undefined,
  focusFirstInvalid: undefined,
  disabled: undefined,
  id: undefined,
  as: 'form',
});

const emit = defineEmits<{
  submit: [values: TValues];
  invalid: [errors: Record<string, string[]>];
}>();

const api = useForm<TValues>({
  initialValues: props.initialValues,
  schema: props.schema,
  resolver: props.resolver,
  validateOn: props.validateOn,
  validateOnMount: props.validateOnMount,
  novalidate: () => props.novalidate,
  focusFirstInvalid: () => props.focusFirstInvalid,
  disabled: () => props.disabled,
  id: () => props.id,
  onSubmit: values => emit('submit', values),
  onInvalid: ctx => emit('invalid', ctx.errors as Record<string, string[]>),
});

provideFormPrimitiveContext(api as never);
defineExpose({
  element: api.element,
  values: api.values,
  errors: api.errors,
  meta: api.meta,
  submit: api.submit,
  reset: api.reset,
  validate: api.validate,
});

const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :values="api.values"
      :errors="api.errors.value"
      :meta="api.meta.value"
      :is-submitting="api.isSubmitting.value"
    />
  </TemplateMerge>
  <form v-else-if="as === 'form'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :values="api.values"
      :errors="api.errors.value"
      :meta="api.meta.value"
      :is-submitting="api.isSubmitting.value"
    />
  </form>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :values="api.values"
      :errors="api.errors.value"
      :meta="api.meta.value"
      :is-submitting="api.isSubmitting.value"
    />
  </component>
</template>

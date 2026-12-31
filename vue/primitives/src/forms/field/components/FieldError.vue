<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Validation error message (`role="alert"`) linked via `aria-errormessage` inside `FieldRoot`. */
export interface FieldErrorProps extends /* @vue-ignore */ PrimitiveAttributes {
  forceMount?: boolean;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFieldContext } from '../composables/context';

withDefaults(defineProps<FieldErrorProps>(), { forceMount: false, as: 'p' });
const api = injectFieldContext();
const { error } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template' && (forceMount || api.invalid.value)" :part="error">
    <slot :props="error" :message="api.errorMessage.value" :errors="api.errors.value">
      {{ api.errorMessage.value }}
    </slot>
  </TemplateMerge>
  <p v-else-if="as === 'p' && (forceMount || api.invalid.value)" v-bind="error" :ref="error.ref">
    <slot :props="error" :message="api.errorMessage.value" :errors="api.errors.value">
      {{ api.errorMessage.value }}
    </slot>
  </p>
  <component :is="as" v-else-if="forceMount || api.invalid.value" v-bind="error" :ref="error.ref">
    <slot :props="error" :message="api.errorMessage.value" :errors="api.errors.value">
      {{ api.errorMessage.value }}
    </slot>
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Submit button (`type="submit"`) inside `FormRoot`, automatically disabled while submitting. */
export interface FormSubmitProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFormPrimitiveContext } from '../composables/context';

withDefaults(defineProps<FormSubmitProps>(), { as: 'button' });
const api = injectFormPrimitiveContext();
const { submit } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="submit">
    <slot :props="submit" :is-submitting="api.isSubmitting.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="submit" :ref="submit.ref">
    <slot :props="submit" :is-submitting="api.isSubmitting.value" />
  </button>
  <component :is="as" v-else v-bind="submit" :ref="submit.ref">
    <slot :props="submit" :is-submitting="api.isSubmitting.value" />
  </component>
</template>

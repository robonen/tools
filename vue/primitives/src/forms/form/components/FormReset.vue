<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Reset button (`type="reset"`) inside `FormRoot`. */
export interface FormResetProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectFormPrimitiveContext } from '../composables/context';

withDefaults(defineProps<FormResetProps>(), { as: 'button' });
const api = injectFormPrimitiveContext();
const { reset } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="reset">
    <slot :props="reset" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="reset" :ref="reset.ref">
    <slot :props="reset" />
  </button>
  <component :is="as" v-else v-bind="reset" :ref="reset.ref">
    <slot :props="reset" />
  </component>
</template>

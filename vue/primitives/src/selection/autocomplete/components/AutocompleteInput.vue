<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Text input (`role="combobox"`) inside `AutocompleteRoot`. */
export interface AutocompleteInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAutocompleteContext } from '../composables/context';

withDefaults(defineProps<AutocompleteInputProps>(), { as: 'input' });
const api = injectAutocompleteContext();
defineExpose({ element: api.inputElement });
const { input } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref">
    <slot :props="input" />
  </component>
</template>

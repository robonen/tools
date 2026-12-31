<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Clear button inside `AutocompleteRoot`. */
export interface AutocompleteClearProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAutocompleteContext } from '../composables/context';

withDefaults(defineProps<AutocompleteClearProps>(), { as: 'button' });
const api = injectAutocompleteContext();
const { clear } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="clear">
    <slot :props="clear" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="clear" :ref="clear.ref">
    <slot :props="clear" />
  </button>
  <component :is="as" v-else v-bind="clear" :ref="clear.ref">
    <slot :props="clear" />
  </component>
</template>

<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The text `<input>` inside a `MaskedInputRoot` driven by the mask engine.
 */
export interface MaskedInputInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own input. @default 'input' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMaskedInputContext } from '../composables/context';

withDefaults(defineProps<MaskedInputInputProps>(), {
  as: 'input',
});

const api = injectMaskedInputContext();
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

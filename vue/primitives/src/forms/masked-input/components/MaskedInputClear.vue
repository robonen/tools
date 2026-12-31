<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Button that clears the `MaskedInputRoot` value and returns focus to the input.
 */
export interface MaskedInputClearProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMaskedInputContext } from '../composables/context';

withDefaults(defineProps<MaskedInputClearProps>(), {
  as: 'button',
});

const api = injectMaskedInputContext();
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

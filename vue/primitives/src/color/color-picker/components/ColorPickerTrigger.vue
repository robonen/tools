<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button toggling the color picker popup inside `ColorPickerRoot`. */
export interface ColorPickerTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectColorPickerContext } from '../composables/context';

withDefaults(defineProps<ColorPickerTriggerProps>(), { as: 'button' });
const api = injectColorPickerContext();
const { trigger } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :open="api.open.value" :value="api.value.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="api.open.value" :value="api.value.value" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="api.open.value" :value="api.value.value" />
  </component>
</template>

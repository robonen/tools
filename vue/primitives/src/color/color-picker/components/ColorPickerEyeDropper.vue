<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button invoking the browser native EyeDropper API inside `ColorPickerRoot`. */
export interface ColorPickerEyeDropperProps extends /* @vue-ignore */ PrimitiveAttributes {
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectColorPickerContext } from '../composables/context';

withDefaults(defineProps<ColorPickerEyeDropperProps>(), { as: 'button' });
const api = injectColorPickerContext();
const { eyeDropper } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="eyeDropper">
    <slot :props="eyeDropper" :supported="api.eyeDropperSupported.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="eyeDropper" :ref="eyeDropper.ref">
    <slot :props="eyeDropper" :supported="api.eyeDropperSupported.value" />
  </button>
  <component :is="as" v-else v-bind="eyeDropper" :ref="eyeDropper.ref">
    <slot :props="eyeDropper" :supported="api.eyeDropperSupported.value" />
  </component>
</template>

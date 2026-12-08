<script setup lang="ts">
import type { PartBindings } from '../types';
import { onMounted } from 'vue';

// Vapor build of `TemplateMerge`: Vapor slots are DOM blocks, so nothing is
// merged; the slot binds the part itself with `v-bind="props" :ref="props.ref"`.
const { part } = defineProps<{ part: PartBindings }>();

if (__DEV__) {
  onMounted(() => {
    const id = part.id;

    if (typeof id === 'string' && globalThis.document?.getElementById(id) === null)
      console.warn(`[primitives] as="template": no element with id "${id}" after mount. In the Vapor build bind \`v-bind="props" :ref="props.ref"\` on your element.`);
  });
}
</script>

<template>
  <slot />
</template>

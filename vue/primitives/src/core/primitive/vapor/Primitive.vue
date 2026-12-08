<script setup lang="ts" generic="As extends PrimitiveAs = 'div'">
import type { ExtractPrimitiveProps, PrimitiveAs } from '../Primitive';
import { onMounted, useAttrs } from 'vue';

// Vapor build of `Primitive`. Vapor slots are DOM blocks, not VNodes, so
// `as="template"` cannot merge attributes onto the slotted element: it renders
// the slot as is, and the part bindings must be bound with `v-bind="props"`.
const { as = 'div' } = defineProps<{ as?: As } & /* @vue-ignore */ ExtractPrimitiveProps<As>>();

if (__DEV__) {
  const attrs = useAttrs();
  onMounted(() => {
    if (as === 'template' && Object.keys(attrs).length > 0)
      console.warn('[primitives] as="template" in the Vapor build does not merge attributes onto the slot; bind `v-bind="props"` on your element.');
  });
}
</script>

<template>
  <slot v-if="as === 'template'" />
  <component :is="as" v-else>
    <slot />
  </component>
</template>

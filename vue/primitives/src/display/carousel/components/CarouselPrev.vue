<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button navigating to the previous slide in `CarouselRoot`. */
export interface CarouselPrevProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';

withDefaults(defineProps<CarouselPrevProps>(), {
  as: 'button',
});

const api = injectCarouselContext();
const { prev } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="prev">
    <slot :props="prev" :disabled="!api.canPrev.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="prev" :ref="prev.ref">
    <slot :props="prev" :disabled="!api.canPrev.value" />
  </button>
  <component :is="as" v-else v-bind="prev" :ref="prev.ref">
    <slot :props="prev" :disabled="!api.canPrev.value" />
  </component>
</template>

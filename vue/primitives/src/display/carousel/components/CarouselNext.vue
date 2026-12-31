<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Button navigating to the next slide in `CarouselRoot`. */
export interface CarouselNextProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'button' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCarouselContext } from '../composables/context';

withDefaults(defineProps<CarouselNextProps>(), {
  as: 'button',
});

const api = injectCarouselContext();
const { next } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="next">
    <slot :props="next" :disabled="!api.canNext.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="next" :ref="next.ref">
    <slot :props="next" :disabled="!api.canNext.value" />
  </button>
  <component :is="as" v-else v-bind="next" :ref="next.ref">
    <slot :props="next" :disabled="!api.canNext.value" />
  </component>
</template>

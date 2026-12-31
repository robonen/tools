<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Individual radio star/score item inside `RatingRoot`. */
export interface RatingItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** 1-based score represented by this item (`1..max`). */
  index: number;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectRatingContext } from '../composables/context';
import { useRatingItem } from '../composables/useRating';

const props = withDefaults(defineProps<RatingItemProps>(), {
  as: 'span',
});

const rating = injectRatingContext();
const api = useRatingItem({
  rating,
  index: () => props.index,
});

defineExpose({
  element: api.element,
  state: api.state,
  checked: api.checked,
});
const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :state="api.state.value" :checked="api.checked.value" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="item" :ref="item.ref">
    <slot :props="item" :state="api.state.value" :checked="api.checked.value" />
  </span>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :state="api.state.value" :checked="api.checked.value" />
  </component>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Draggable handle inside `ScrollAreaScrollbar` whose size and `translate3d`
 * offset track the viewport scroll position.
 */
export interface ScrollAreaThumbProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {
  /** Keep mounted regardless of `hasThumb`. @default false */
  forceMount?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectScrollAreaScrollbarContext } from '../composables/context';
import { useScrollAreaThumb } from '../composables/useScrollAreaParts';

const props = withDefaults(defineProps<ScrollAreaThumbProps>(), {
  as: 'div',
  forceMount: undefined,
});

const scrollbar = injectScrollAreaScrollbarContext();
const api = useScrollAreaThumb({
  scrollbar,
  forceMount: () => props.forceMount,
});

const {
  isPresent,
  parts: { thumb },
} = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <div
    v-if="isPresent && as === 'div'"
    v-bind="thumb"
    :ref="thumb.ref"
  >
    <slot :props="thumb" />
  </div>
  <TemplateMerge
    v-else-if="isPresent && as === 'template'"
    :part="thumb"
  >
    <slot :props="thumb" />
  </TemplateMerge>
  <Primitive
    v-else-if="isPresent"
    :as="as"
    v-bind="thumb"
    :ref="thumb.ref"
  >
    <slot :props="thumb" />
  </Primitive>
</template>

<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Junction square where horizontal and vertical scrollbars meet. Renders only
 * when both axes are enabled, measurable (`width > 0 && height > 0`), and
 * `type !== 'scroll'`.
 */
export interface ScrollAreaCornerProps extends PrimitiveProps, /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectScrollAreaContext } from '../composables/context';
import { useScrollAreaCorner } from '../composables/useScrollAreaParts';

withDefaults(defineProps<ScrollAreaCornerProps>(), {
  as: 'div',
});

const scrollArea = injectScrollAreaContext();
const api = useScrollAreaCorner({ scrollArea });

const {
  rendered,
  parts: { corner },
} = api;

defineExpose({
  $el: api.element,
  element: api.element,
});
</script>

<template>
  <div
    v-if="rendered && as === 'div'"
    v-bind="corner"
    :ref="corner.ref"
  >
    <slot :props="corner" />
  </div>
  <TemplateMerge
    v-else-if="rendered && as === 'template'"
    :part="corner"
  >
    <slot :props="corner" />
  </TemplateMerge>
  <Primitive
    v-else-if="rendered"
    :as="as"
    v-bind="corner"
    :ref="corner.ref"
  >
    <slot :props="corner" />
  </Primitive>
</template>

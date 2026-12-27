<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Non-interactive gap placeholder (`data-type="ellipsis"`) rendered where pages
 * are collapsed into an ellipsis. Defaults to `…` (`&#8230;`).
 */
export interface PaginationEllipsisProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element or component to render, or `'template'` to merge onto child. @default 'span' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { usePaginationEllipsis } from '../composables/usePaginationParts';

defineProps<PaginationEllipsisProps>();

const api = usePaginationEllipsis();

defineExpose({ element: api.element });

const { ellipsis } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="ellipsis">
    <slot :props="ellipsis">
      &#8230;
    </slot>
  </TemplateMerge>
  <span v-else-if="!as || as === 'span'" v-bind="ellipsis" :ref="ellipsis.ref">
    <slot :props="ellipsis">&#8230;</slot>
  </span>
  <Primitive v-else :as="as" v-bind="ellipsis" :ref="ellipsis.ref">
    <slot :props="ellipsis">
      &#8230;
    </slot>
  </Primitive>
</template>

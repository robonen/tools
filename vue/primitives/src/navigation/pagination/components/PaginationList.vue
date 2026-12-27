<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Container for the visible sequence of page buttons and ellipsis placeholders.
 * Exposes `items` (`Array<{ type: 'page', value } | { type: 'ellipsis' }>`) to
 * its default slot.
 */
export interface PaginationListProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectPaginationContext } from '../composables/context';
import { usePaginationList } from '../composables/usePaginationParts';

defineProps<PaginationListProps>();

const pagination = injectPaginationContext();
const api = usePaginationList({ pagination });

defineExpose({
  element: api.element,
  items: api.items,
});

const { items } = api;
const { list } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="list">
    <slot :props="list" :items="items" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="list" :ref="list.ref">
    <slot :props="list" :items="items" />
  </div>
  <Primitive v-else :as="as" v-bind="list" :ref="list.ref">
    <slot :props="list" :items="items" />
  </Primitive>
</template>

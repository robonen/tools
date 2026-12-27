<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Navigation landmark (`<nav aria-label="pagination">`) that owns the 1-based
 * current page (`v-model:page` or `defaultPage`), derives `pageCount` from
 * `total` and `pageSize` (`itemsPerPage`), clamps `page` automatically when
 * `total` shrinks, and provides pagination state to all child parts.
 */
export interface PaginationRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Controlled 1-based current page (`v-model:page`). */
  page?: number;
  /** Initial 1-based page for uncontrolled usage. @default 1 */
  defaultPage?: number;
  /** Total number of items across all pages. @default 0 */
  total?: number;
  /** Number of items per page; combined with `total` to derive `pageCount`. @default 10 */
  pageSize?: number;
  /** Alias for `pageSize`. @default 10 */
  itemsPerPage?: number;
  /** Number of sibling page buttons shown on each side of the current page. @default 1 */
  siblingCount?: number;
  /** Always keep first and last page buttons visible when ellipses are shown. @default false */
  showEdges?: boolean;
  /** Disable the entire pagination and every child control. @default false */
  disabled?: boolean;
  /** Accessible `aria-label` on the `<nav>` landmark (`null` omits the attribute). @default 'pagination' */
  label?: string | null;
  /** Element or component to render, or `'template'` to merge onto child. @default 'nav' */
  as?: string | Component;
}

/** Emits contract for `PaginationRoot` (`v-model:page`). */
export interface PaginationRootEmits {
  /** Fired when the active 1-based page changes. */
  'update:page': [value: number];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { providePaginationContext } from '../composables/context';
import { usePagination } from '../composables/usePagination';

const props = withDefaults(defineProps<PaginationRootProps>(), {
  page: undefined,
  total: undefined,
  pageSize: undefined,
  itemsPerPage: undefined,
  siblingCount: undefined,
  showEdges: undefined,
  disabled: undefined,
  label: 'pagination',
});

const emit = defineEmits<PaginationRootEmits>();

const api = usePagination({
  page: () => props.page,
  defaultPage: props.defaultPage,
  total: () => props.total,
  pageSize: () => props.pageSize,
  itemsPerPage: () => props.itemsPerPage,
  siblingCount: () => props.siblingCount,
  showEdges: () => props.showEdges,
  disabled: () => props.disabled,
  label: () => props.label,
  onChange: next => emit('update:page', next),
});

providePaginationContext(api);

defineExpose({
  element: api.element,
  page: api.page,
  pageCount: api.pageCount,
  items: api.items,
  isFirstPage: api.isFirstPage,
  isLastPage: api.isLastPage,
  setPage: api.setPage,
  first: api.first,
  prev: api.prev,
  next: api.next,
  last: api.last,
});

const { page: currentPage, pageCount, items } = api;
const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :page="currentPage" :page-count="pageCount" :items="items" />
  </TemplateMerge>
  <nav v-else-if="!as || as === 'nav'" v-bind="root" :ref="root.ref">
    <slot :props="root" :page="currentPage" :page-count="pageCount" :items="items" />
  </nav>
  <Primitive v-else :as="as" v-bind="root" :ref="root.ref">
    <slot :props="root" :page="currentPage" :page-count="pageCount" :items="items" />
  </Primitive>
</template>

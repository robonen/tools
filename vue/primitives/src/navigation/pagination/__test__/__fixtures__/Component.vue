<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  PaginationEllipsis,
  PaginationFirst,
  PaginationLast,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
  PaginationRoot,
} from '../../index';

const props = withDefaults(defineProps<{
  total?: number;
  pageSize?: number;
  siblingCount?: number;
  showEdges?: boolean;
  disabled?: boolean;
  defaultPage?: number;
  label?: string | null;
}>(), {
  total: 100,
  pageSize: 10,
  siblingCount: 1,
  showEdges: false,
  disabled: false,
  defaultPage: 1,
  label: 'Results pagination',
});

const current = shallowRef<number | undefined>(props.defaultPage);
</script>

<template>
  <div class="pg-wrap">
    <PaginationRoot
      v-slot="{ page, pageCount }"
      :page="current"
      :default-page="props.defaultPage"
      :total="props.total"
      :page-size="props.pageSize"
      :sibling-count="props.siblingCount"
      :show-edges="props.showEdges"
      :disabled="props.disabled"
      :label="props.label"
      class="pg-root"
      @update:page="(val: number) => { current = val; }"
    >
      <PaginationList v-slot="{ items }" class="pg-list">
        <PaginationFirst class="pg-first" />
        <PaginationPrev class="pg-prev" />

        <template
          v-for="(entry, idx) in items"
          :key="entry.type === 'page' ? `p-${entry.value}` : `e-${idx}`"
        >
          <PaginationListItem
            v-if="entry.type === 'page'"
            :value="entry.value"
            class="pg-item"
          />
          <PaginationEllipsis v-else class="pg-ellipsis" />
        </template>

        <PaginationNext class="pg-next" />
        <PaginationLast class="pg-last" />
      </PaginationList>

      <output data-slot-summary hidden>{{ page }}/{{ pageCount }}</output>
    </PaginationRoot>

    <output data-page>{{ current }}/{{ Math.max(1, Math.ceil(props.total / props.pageSize)) }}</output>
  </div>
</template>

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
      v-slot="{ props: rootProps, page, pageCount }"
      as="template"
      :page="current"
      :default-page="props.defaultPage"
      :total="props.total"
      :page-size="props.pageSize"
      :sibling-count="props.siblingCount"
      :show-edges="props.showEdges"
      :disabled="props.disabled"
      :label="props.label"
      @update:page="(val: number) => { current = val; }"
    >
      <nav v-bind="rootProps" :ref="rootProps.ref" class="pg-root custom-root">
        <PaginationList v-slot="{ props: listProps, items }" as="template">
          <div v-bind="listProps" :ref="listProps.ref" class="pg-list custom-list">
            <PaginationFirst v-slot="{ props: firstProps }" as="template">
              <button v-bind="firstProps" :ref="firstProps.ref" class="pg-first custom-first">
                First page
              </button>
            </PaginationFirst>

            <PaginationPrev v-slot="{ props: prevProps }" as="template">
              <button v-bind="prevProps" :ref="prevProps.ref" class="pg-prev custom-prev">
                Previous page
              </button>
            </PaginationPrev>

            <template
              v-for="(entry, idx) in items"
              :key="entry.type === 'page' ? `p-${entry.value}` : `e-${idx}`"
            >
              <PaginationListItem
                v-if="entry.type === 'page'"
                v-slot="{ props: itemProps }"
                as="template"
                :value="entry.value"
              >
                <button v-bind="itemProps" :ref="itemProps.ref" class="pg-item custom-item">
                  {{ entry.value }}
                </button>
              </PaginationListItem>
              <PaginationEllipsis v-else v-slot="{ props: ellipsisProps }" as="template">
                <span v-bind="ellipsisProps" :ref="ellipsisProps.ref" class="pg-ellipsis custom-ellipsis">&#8230;</span>
              </PaginationEllipsis>
            </template>

            <PaginationNext v-slot="{ props: nextProps }" as="template">
              <button v-bind="nextProps" :ref="nextProps.ref" class="pg-next custom-next">
                Next page
              </button>
            </PaginationNext>

            <PaginationLast v-slot="{ props: lastProps }" as="template">
              <button v-bind="lastProps" :ref="lastProps.ref" class="pg-last custom-last">
                Last page
              </button>
            </PaginationLast>
          </div>
        </PaginationList>

        <output data-slot-summary hidden>{{ page }}/{{ pageCount }}</output>
      </nav>
    </PaginationRoot>

    <output data-page>{{ current }}/{{ Math.max(1, Math.ceil(props.total / props.pageSize)) }}</output>
  </div>
</template>

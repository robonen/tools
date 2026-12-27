<script setup lang="ts">
import { shallowRef } from 'vue';
import { usePagination } from '../../index';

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

const pagination = usePagination({
  page: current,
  defaultPage: props.defaultPage,
  total: () => props.total,
  pageSize: () => props.pageSize,
  siblingCount: () => props.siblingCount,
  showEdges: () => props.showEdges,
  disabled: () => props.disabled,
  label: () => props.label,
});

const { page, pageCount, items, getItemProps } = pagination;
const { root, list, ellipsis, first, prev, next, last } = pagination.parts;
</script>

<template>
  <div class="pg-wrap">
    <nav v-bind="root" :ref="root.ref" class="pg-root">
      <div v-bind="list" :ref="list.ref" class="pg-list">
        <button v-bind="first" :ref="first.ref" class="pg-first">
          First page
        </button>
        <button v-bind="prev" :ref="prev.ref" class="pg-prev">
          Previous page
        </button>

        <template
          v-for="(entry, idx) in items"
          :key="entry.type === 'page' ? `p-${entry.value}` : `e-${idx}`"
        >
          <button
            v-if="entry.type === 'page'"
            v-bind="getItemProps(entry.value)"
            class="pg-item"
          >
            {{ entry.value }}
          </button>
          <span v-else v-bind="ellipsis" class="pg-ellipsis">&#8230;</span>
        </template>

        <button v-bind="next" :ref="next.ref" class="pg-next">
          Next page
        </button>
        <button v-bind="last" :ref="last.ref" class="pg-last">
          Last page
        </button>
      </div>
    </nav>

    <output data-page>{{ page }}/{{ pageCount }}</output>
  </div>
</template>

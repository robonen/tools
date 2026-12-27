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

const props = withDefaults(defineProps<{ n?: number }>(), { n: 1 });
const activePage = shallowRef(3);
</script>

<template>
  <div>
    <button type="button" data-flip @click="activePage = activePage === 3 ? 6 : 3">
      Flip
    </button>
    <PaginationRoot
      v-for="i in props.n"
      :key="i"
      :page="activePage"
      :total="100"
      :page-size="10"
      show-edges
      :label="`Pages ${i}`"
    >
      <PaginationList v-slot="{ items }">
        <PaginationFirst />
        <PaginationPrev />
        <template
          v-for="(entry, idx) in items"
          :key="entry.type === 'page' ? `p-${entry.value}` : `e-${idx}`"
        >
          <PaginationListItem v-if="entry.type === 'page'" :value="entry.value" />
          <PaginationEllipsis v-else />
        </template>
        <PaginationNext />
        <PaginationLast />
      </PaginationList>
    </PaginationRoot>
  </div>
</template>

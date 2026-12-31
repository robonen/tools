<script setup lang="ts">
import { useVirtualList } from '../../index';

const props = withDefaults(defineProps<{
  count?: number;
}>(), {
  count: 2000,
});

const items = Array.from({ length: props.count }, (_, i) => `Row ${i + 1}`);
const api = useVirtualList({
  items,
  estimateSize: 32,
  overscan: 2,
});
const { root, content } = api.parts;
</script>

<template>
  <div v-bind="root" :ref="root.ref" aria-label="Log list" style="height: 160px; width: 240px;">
    <div v-bind="content">
      <div
        v-for="entry in api.items.value"
        :key="entry.key"
        v-bind="entry.props"
        :ref="entry.props.ref"
        style="height: 32px;"
      >
        {{ entry.data }}
      </div>
    </div>
  </div>
</template>

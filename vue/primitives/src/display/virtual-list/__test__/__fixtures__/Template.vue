<script setup lang="ts">
import { VirtualListContent, VirtualListRoot } from '../../index';

const props = withDefaults(defineProps<{
  count?: number;
}>(), {
  count: 2000,
});

const items = Array.from({ length: props.count }, (_, i) => `Row ${i + 1}`);
</script>

<template>
  <VirtualListRoot
    as="template"
    :items="items"
    :estimate-size="32"
    :overscan="2"
    v-slot="{ props: rootProps }"
  >
    <div v-bind="rootProps" :ref="rootProps.ref" aria-label="Log list" style="height: 160px; width: 240px;">
      <VirtualListContent v-slot="{ item }">
        <div style="height: 32px;">
          {{ item }}
        </div>
      </VirtualListContent>
    </div>
  </VirtualListRoot>
</template>

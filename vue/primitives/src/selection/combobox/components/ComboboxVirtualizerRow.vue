<script setup lang="ts">
import type { UseVirtualListItem } from '@robonen/vue';
import { provideComboboxVirtualRowContext } from '../composables/context';

const props = defineProps<{
  item: UseVirtualListItem<unknown>;
  total: number;
}>();

provideComboboxVirtualRowContext({
  posinset: () => props.item.index + 1,
  setsize: () => props.total,
});
</script>

<template>
  <div
    :ref="props.item.props.ref"
    :data-index="props.item.index"
    :style="props.item.props.style"
    data-primitives-combobox-virtual-row=""
  >
    <slot />
  </div>
</template>

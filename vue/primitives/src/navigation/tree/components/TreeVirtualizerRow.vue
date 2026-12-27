<script lang="ts">
import type { VirtualItem } from '@robonen/vue';
import type { FlatItem } from '../composables/flatten';

export interface TreeVirtualizerRowProps<T = unknown> {
  virtualItem: VirtualItem<FlatItem<T>>;
}
</script>

<script setup lang="ts" generic="T = unknown">
const props = defineProps<TreeVirtualizerRowProps<T>>();
</script>

<template>
  <div
    :ref="props.virtualItem.props.ref"
    role="presentation"
    :data-index="props.virtualItem.index"
    :style="props.virtualItem.props.style"
    data-primitives-tree-virtual-row=""
  >
    <slot />
  </div>
</template>

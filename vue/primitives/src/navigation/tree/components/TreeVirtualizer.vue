<script lang="ts">
import type { UseVirtualListOptions } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { FlatItem } from '../composables/flatten';

/**
 * Virtualized renderer inside a scrollable `TreeRoot`: mounts only the visible
 * window of `flatItems` with Fenwick-tree dynamic height measurement while
 * keeping keyboard navigation (including jumping to off-screen parents via
 * `ArrowLeft`) and typeahead functional across the full tree.
 */
export interface TreeVirtualizerProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Estimated row height in pixels (number or `(item, index) => number`). @default 32 */
  estimateSize?: UseVirtualListOptions<FlatItem<T>>['estimateSize'];
  /** Extra rows rendered above and below the scroll viewport. @default 5 */
  overscan?: number;
  /** Assumed container height before measurement (also used for SSR window). @default 240 */
  initialContainerSize?: number;
  /** Extract searchable text for off-screen typeahead when `getLabel` is not set on `TreeRoot`. */
  textContent?: (item: FlatItem<T>) => string;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = unknown">
import type { UseTreeReturn } from '../composables/useTree';
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectTreeContext } from '../composables/context';
import { useTreeVirtualizer } from '../composables/useTreeItem';
import TreeVirtualizerRow from './TreeVirtualizerRow.vue';

const props = defineProps<TreeVirtualizerProps<T>>();

const tree = injectTreeContext() as unknown as UseTreeReturn<T>;
const api = useTreeVirtualizer<T>({
  tree,
  estimateSize: props.estimateSize,
  overscan: props.overscan,
  initialContainerSize: props.initialContainerSize,
  textContent: props.textContent,
});

defineExpose({
  scrollTo: api.scrollTo,
  range: api.range,
  totalSize: api.totalSize,
});

const { virtualItems } = api;
const { wrapper } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="wrapper">
    <slot :props="wrapper" :virtual-items="virtualItems" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="wrapper">
    <TreeVirtualizerRow
      v-for="vItem in virtualItems"
      :key="vItem.key"
      :virtual-item="vItem"
    >
      <slot :item="vItem.data" :virtual-item="vItem" :index="vItem.index" />
    </TreeVirtualizerRow>
  </div>
  <Primitive v-else :as="as" v-bind="wrapper">
    <TreeVirtualizerRow
      v-for="vItem in virtualItems"
      :key="vItem.key"
      :virtual-item="vItem"
    >
      <slot :item="vItem.data" :virtual-item="vItem" :index="vItem.index" />
    </TreeVirtualizerRow>
  </Primitive>
</template>

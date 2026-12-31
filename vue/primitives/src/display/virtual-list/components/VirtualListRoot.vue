<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { VirtualListAxis } from '../composables/useVirtualList';

/**
 * Standalone Fenwick-tree virtualized list primitive (`role="list"`) built on
 * `@robonen/vue`'s `useVirtualList`. Mounts only visible rows + `overscan` with
 * dynamic ResizeObserver measurement and O(log N) `scrollTo(index)`.
 */
export interface VirtualListRootProps<T = unknown> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Full item dataset. */
  items: readonly T[];
  /** Estimated size per item in px or per-item estimator. @default 48 */
  estimateSize?: number | ((item: T, index: number) => number);
  /** Scroll axis (`'y' | 'x'`). @default 'y' */
  axis?: VirtualListAxis;
  /** Extra items rendered outside the visible viewport. @default 5 */
  overscan?: number;
  /** Virtual gap between items in px. @default 0 */
  gap?: number;
  paddingStart?: number;
  paddingEnd?: number;
  getItemKey?: (item: T, index: number) => PropertyKey;
  id?: string;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="T = unknown">
import { TemplateMerge } from '../../../core/parts';
import { provideVirtualListContext } from '../composables/context';
import { useVirtualList } from '../composables/useVirtualList';

const props = withDefaults(defineProps<VirtualListRootProps<T>>(), {
  estimateSize: 48,
  axis: 'y',
  overscan: 5,
  gap: 0,
  paddingStart: 0,
  paddingEnd: 0,
  getItemKey: undefined,
  id: undefined,
  as: 'div',
});

const api = useVirtualList<T>({
  items: () => props.items,
  estimateSize: props.estimateSize,
  axis: props.axis,
  overscan: props.overscan,
  gap: props.gap,
  paddingStart: props.paddingStart,
  paddingEnd: props.paddingEnd,
  getItemKey: props.getItemKey,
  id: () => props.id,
});

provideVirtualListContext(api as never);
defineExpose({
  element: api.element,
  totalSize: api.totalSize,
  range: api.range,
  isScrolling: api.isScrolling,
  scrollTo: api.scrollTo,
});

const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :items="api.items.value" :total-size="api.totalSize.value" :range="api.range.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :total-size="api.totalSize.value" :range="api.range.value" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :items="api.items.value" :total-size="api.totalSize.value" :range="api.range.value" />
  </component>
</template>

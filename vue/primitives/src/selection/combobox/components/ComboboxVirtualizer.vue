<script lang="ts">
import type { UseVirtualListOptions } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { ComboboxAcceptableValue } from '../composables/filter';

/**
 * Virtualized list renderer inside `ComboboxViewport`: filters `options` and
 * mounts only the visible window of `ComboboxItem`s with dynamic height
 * measurement (`ResizeObserver` + Fenwick tree) and `aria-setsize` /
 * `aria-posinset` screen-reader metadata.
 */
export interface ComboboxVirtualizerProps<V = ComboboxAcceptableValue> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Full option array to filter and virtualize. */
  options: readonly V[];
  /** Extract searchable text for each option. */
  textContent?: (option: V) => string;
  /** Predicate marking an option as disabled during keyboard navigation. */
  disabled?: (option: V) => boolean;
  /** Estimated row height in pixels (number or `(option, index) => number`). @default 36 */
  estimateSize?: UseVirtualListOptions<V>['estimateSize'];
  /** Extra rows rendered above and below the viewport. @default 5 */
  overscan?: number;
  /** Assumed viewport height before measurement (also used for SSR window). @default 240 */
  initialContainerSize?: number;
  /** Stable key extractor for dynamic height caching across filter updates. */
  getItemKey?: (option: V, index: number) => PropertyKey;
  /** Element or component to render, or `'template'` to merge onto child. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="V = ComboboxAcceptableValue">
import type { UseComboboxReturn } from '../composables/useCombobox';
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { injectComboboxContentContext, injectComboboxContext } from '../composables/context';
import { useComboboxVirtualizer } from '../composables/useComboboxContent';
import ComboboxVirtualizerRow from './ComboboxVirtualizerRow.vue';

const props = defineProps<ComboboxVirtualizerProps<V>>();

const combobox = injectComboboxContext() as unknown as UseComboboxReturn<V>;
const content = injectComboboxContentContext();

const api = useComboboxVirtualizer<V>({
  combobox,
  content,
  options: () => props.options,
  textContent: props.textContent,
  disabled: props.disabled,
  estimateSize: props.estimateSize,
  overscan: props.overscan,
  initialContainerSize: props.initialContainerSize,
  getItemKey: props.getItemKey,
});

defineExpose({
  scrollTo: api.scrollTo,
  range: api.range,
  totalSize: api.totalSize,
});

const { virtualItems, filteredOptions } = api;
const { wrapper } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="wrapper">
    <slot :props="wrapper" :virtual-items="virtualItems" :filtered-options="filteredOptions" />
  </TemplateMerge>
  <div v-else-if="!as || as === 'div'" v-bind="wrapper">
    <ComboboxVirtualizerRow
      v-for="vItem in virtualItems"
      :key="vItem.key"
      :item="vItem"
      :total="filteredOptions.length"
    >
      <slot :option="vItem.data" :virtual-item="vItem" :index="vItem.index" />
    </ComboboxVirtualizerRow>
  </div>
  <Primitive v-else :as="as" v-bind="wrapper">
    <ComboboxVirtualizerRow
      v-for="vItem in virtualItems"
      :key="vItem.key"
      :item="vItem"
      :total="filteredOptions.length"
    >
      <slot :option="vItem.data" :virtual-item="vItem" :index="vItem.index" />
    </ComboboxVirtualizerRow>
  </Primitive>
</template>

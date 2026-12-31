<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Inner sized track inside `VirtualListRoot` that positions only the visible
 * virtualized items with `role="listitem"` and `aria-posinset`/`aria-setsize`.
 */
export interface VirtualListContentProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectVirtualListContext } from '../composables/context';

withDefaults(defineProps<VirtualListContentProps>(), {
  as: 'div',
});

const api = injectVirtualListContext();
const { content } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="content">
    <slot :props="content" :items="api.items.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="content">
    <div
      v-for="entry in api.items.value"
      :key="entry.key"
      :ref="entry.props.ref"
      role="listitem"
      :aria-setsize="entry.props['aria-setsize']"
      :aria-posinset="entry.props['aria-posinset']"
      :data-index="entry.index"
      :style="entry.props.style"
    >
      <slot :item="entry.data" :index="entry.index" :props="entry.props" />
    </div>
  </div>
  <component :is="as" v-else v-bind="content">
    <div
      v-for="entry in api.items.value"
      :key="entry.key"
      :ref="entry.props.ref"
      role="listitem"
      :aria-setsize="entry.props['aria-setsize']"
      :aria-posinset="entry.props['aria-posinset']"
      :data-index="entry.index"
      :style="entry.props.style"
    >
      <slot :item="entry.data" :index="entry.index" :props="entry.props" />
    </div>
  </component>
</template>

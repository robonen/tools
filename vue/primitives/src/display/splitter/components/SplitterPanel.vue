<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Resizable pane inside a `SplitterGroup`. Sizes are percentages (`0–100`)
 * applied via CSS flexbox (`flex: <size> 1 0px`), with optional `minSize`,
 * `maxSize`, and `collapsible` behavior.
 */
export interface SplitterPanelProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Optional explicit DOM id. */
  id?: string;
  /** Explicit panel order when panels are rendered conditionally. */
  order?: number;
  /** Initial percentage size (`0–100`). */
  defaultSize?: number;
  /** Minimum expanded percentage size (`0–100`). @default 10 */
  minSize?: number;
  /** Maximum percentage size (`0–100`). @default 100 */
  maxSize?: number;
  /** Allow collapsing to `collapsedSize`. @default false */
  collapsible?: boolean;
  /** Percentage size when collapsed. @default 0 */
  collapsedSize?: number;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSplitterGroupContext } from '../composables/context';
import { useSplitterPanel } from '../composables/useSplitter';

const props = withDefaults(defineProps<SplitterPanelProps>(), {
  id: undefined,
  order: undefined,
  defaultSize: undefined,
  minSize: undefined,
  maxSize: undefined,
  collapsible: undefined,
  collapsedSize: undefined,
  as: 'div',
});

const emit = defineEmits<{
  resize: [size: number, prevSize: number | undefined];
  collapse: [];
  expand: [];
}>();

const group = injectSplitterGroupContext();
const api = useSplitterPanel({
  group,
  id: () => props.id,
  order: () => props.order,
  defaultSize: () => props.defaultSize,
  minSize: () => props.minSize,
  maxSize: () => props.maxSize,
  collapsible: () => props.collapsible,
  collapsedSize: () => props.collapsedSize,
  onResize: (size, prev) => emit('resize', size, prev),
  onCollapse: () => emit('collapse'),
  onExpand: () => emit('expand'),
});

defineExpose({
  element: api.element,
  size: api.size,
  isCollapsed: api.isCollapsed,
  isExpanded: api.isExpanded,
  collapse: api.collapse,
  expand: api.expand,
  resize: api.resize,
});

const { panel } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="panel">
    <slot :props="panel" :size="api.size.value" :is-collapsed="api.isCollapsed.value" :is-expanded="api.isExpanded.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="panel" :ref="panel.ref">
    <slot :props="panel" :size="api.size.value" :is-collapsed="api.isCollapsed.value" :is-expanded="api.isExpanded.value" />
  </div>
  <component :is="as" v-else v-bind="panel" :ref="panel.ref">
    <slot :props="panel" :size="api.size.value" :is-collapsed="api.isCollapsed.value" :is-expanded="api.isExpanded.value" />
  </component>
</template>

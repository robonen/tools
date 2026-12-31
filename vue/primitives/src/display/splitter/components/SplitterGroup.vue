<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { SplitterDirection } from '../composables/useSplitter';

/**
 * Container coordinating resizable `SplitterPanel` regions separated by
 * `SplitterResizeHandle` controls (WAI-ARIA Window Splitter pattern).
 * Supports horizontal and vertical layouts, RTL direction, keyboard resizing,
 * collapsible panes, and optional `localStorage` persistence via `autoSaveId`.
 */
export interface SplitterGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Split orientation (`'horizontal' | 'vertical'`). @default 'horizontal' */
  direction?: SplitterDirection;
  /** Reading direction (`'ltr' | 'rtl'`, inherits from `ConfigProvider`). */
  dir?: Direction;
  /** Controlled panel sizes (percentages summing to 100). */
  layout?: number[];
  /** Initial uncontrolled panel sizes. */
  defaultLayout?: number[];
  /** Percentage delta applied per arrow key press. @default 10 */
  keyboardResizeBy?: number;
  /** Optional `localStorage` key used to persist layout across reloads. */
  autoSaveId?: string;
  /** Optional explicit DOM id. */
  id?: string;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideSplitterGroupContext } from '../composables/context';
import { useSplitterGroup } from '../composables/useSplitter';

const props = withDefaults(defineProps<SplitterGroupProps>(), {
  direction: undefined,
  dir: undefined,
  layout: undefined,
  keyboardResizeBy: undefined,
  autoSaveId: undefined,
  id: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:layout': [layout: number[]];
  layout: [layout: number[]];
}>();

const api = useSplitterGroup({
  direction: () => props.direction,
  dir: () => props.dir,
  layout: () => props.layout,
  defaultLayout: props.defaultLayout,
  keyboardResizeBy: () => props.keyboardResizeBy,
  autoSaveId: () => props.autoSaveId,
  id: () => props.id,
  onChange: (next) => {
    emit('update:layout', next);
    emit('layout', next);
  },
});

provideSplitterGroupContext(api);
defineExpose({
  element: api.element,
  layout: api.layout,
  setLayout: api.setLayout,
});

const { group } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" :layout="api.layout.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="group" :ref="group.ref">
    <slot :props="group" :layout="api.layout.value" />
  </div>
  <component :is="as" v-else v-bind="group" :ref="group.ref">
    <slot :props="group" :layout="api.layout.value" />
  </component>
</template>

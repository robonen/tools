<script lang="ts">
import type { KeymapOverrides } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { SplitterKeyAction } from '../composables/useSplitter';

/**
 * Interactive Window Splitter divider (`role="separator"`) separating two
 * adjacent `SplitterPanel` panes. Supports pointer dragging, arrow/Shift-arrow
 * stepping, `Home`/`End` bounds, and `Enter` collapse/expand toggle.
 */
export interface SplitterResizeHandleProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Optional explicit DOM id. */
  id?: string;
  /** Disable pointer dragging and keyboard resizing. @default false */
  disabled?: boolean;
  /** Custom keyboard mapping overriding Window Splitter defaults. */
  keymap?: KeymapOverrides<SplitterKeyAction>;
  /** Element tag, component, or `'template'` to merge onto your own element. @default 'div' */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSplitterGroupContext } from '../composables/context';
import { useSplitterResizeHandle } from '../composables/useSplitter';

const props = withDefaults(defineProps<SplitterResizeHandleProps>(), {
  id: undefined,
  disabled: undefined,
  keymap: undefined,
  as: 'div',
});

const emit = defineEmits<{
  dragging: [isDragging: boolean];
}>();

const group = injectSplitterGroupContext();
const api = useSplitterResizeHandle({
  group,
  id: () => props.id,
  disabled: () => props.disabled,
  keymap: () => props.keymap,
  onDragging: isDragging => emit('dragging', isDragging),
});

defineExpose({
  element: api.element,
  isDragging: api.isDragging,
  state: api.state,
});

const { handle } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" :is-dragging="api.isDragging.value" :state="api.state.value" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :is-dragging="api.isDragging.value" :state="api.state.value" />
  </div>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :is-dragging="api.isDragging.value" :state="api.state.value" />
  </component>
</template>

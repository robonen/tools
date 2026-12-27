<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';
import type { TreeSelectionBehavior } from '../composables/context';
import type { TreeNavAction } from '../composables/useTree';

export type TreeModelValue<M extends boolean> = M extends true ? string[] : string | undefined;

/**
 * Hierarchical tree view (`role="tree"`): flattens nested or flat `items` into
 * visible `flatItems` honoring `v-model:expanded`, manages single or multiple
 * `v-model` selection (`selectionBehavior`, `propagateSelect`, `bubbleSelect`,
 * `Shift+Arrow`/`Shift+Click` ranges), and drives single-tabstop WAI-ARIA roving
 * focus, RTL-aware `ArrowLeft`/`ArrowRight`, `PageUp`/`PageDown`/`*`, and
 * typeahead.
 */
export interface TreeRootProps<T = unknown, M extends boolean = false> extends /* @vue-ignore */ PrimitiveAttributes {
  /** Root items; children are resolved via `getChildren`. */
  items: readonly T[];
  /** Extract a unique string key from each item. */
  getKey: (item: T) => string;
  /** Return children of an item, or `undefined`/`null` for leaf nodes. */
  getChildren?: (item: T) => readonly T[] | undefined | null;
  /** Extract searchable text label for typeahead and the agent bridge. */
  getLabel?: (item: T) => string;
  /** Predicate marking an item as disabled in data (also honored for off-screen virtual items). */
  getDisabled?: (item: T) => boolean;
  /** Controlled selected key (`string | undefined`) or keys (`string[]` when `multiple` is true). */
  modelValue?: TreeModelValue<M>;
  /** Initial uncontrolled selected key(s). */
  defaultValue?: string | string[];
  /** Controlled expanded keys (`v-model:expanded`). */
  expanded?: readonly string[];
  /** Initial uncontrolled expanded keys. @default [] */
  defaultExpanded?: readonly string[];
  /** Allow selecting multiple items. @default false */
  multiple?: M;
  /** `'toggle'` flips item membership; `'replace'` resets selection and arms Shift+Arrow/Click ranges. @default 'toggle' */
  selectionBehavior?: TreeSelectionBehavior;
  /** Cascade parent selection/deselection down to all descendants (requires `multiple`). @default false */
  propagateSelect?: boolean;
  /** Bubble selection up to parent when all descendants are selected (requires `multiple`). @default false */
  bubbleSelect?: boolean;
  /** Wrap `ArrowUp`/`ArrowDown` navigation at list boundaries. @default false */
  loop?: boolean;
  /** Disable the entire tree. @default false */
  disabled?: boolean;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: Direction;
  /** Custom navigation key bindings (`null` unbinds a default key). */
  keymap?: Keymap<TreeNavAction>;
  /** Element or component to render, or `'template'` to merge onto child. @default 'ul' */
  as?: string | Component;
}

export interface TreeRootEmits<M extends boolean = false> {
  'update:modelValue': [value: TreeModelValue<M>];
  'update:expanded': [value: string[]];
}
</script>

<script setup lang="ts" generic="T = unknown, M extends boolean = false">
import { TemplateMerge } from '../../../core/parts';
import { Primitive } from '../../../core/primitive';
import { provideTreeContext } from '../composables/context';
import { useTree } from '../composables/useTree';

const props = withDefaults(defineProps<TreeRootProps<T, M>>(), {
  modelValue: undefined,
  expanded: undefined,
  multiple: undefined,
  propagateSelect: undefined,
  bubbleSelect: undefined,
  loop: undefined,
  disabled: undefined,
});

const emit = defineEmits<TreeRootEmits<M>>();

const api = useTree<T>({
  items: () => props.items,
  getKey: props.getKey,
  getChildren: props.getChildren,
  getLabel: props.getLabel,
  getDisabled: props.getDisabled,
  modelValue: () => props.modelValue as string | string[] | undefined,
  defaultValue: props.defaultValue,
  expanded: () => props.expanded,
  defaultExpanded: props.defaultExpanded,
  multiple: () => props.multiple === true || (props.multiple as unknown) === '',
  selectionBehavior: () => props.selectionBehavior,
  propagateSelect: () => props.propagateSelect,
  bubbleSelect: () => props.bubbleSelect,
  loop: () => props.loop,
  disabled: () => props.disabled,
  dir: () => props.dir,
  keymap: () => props.keymap,
  onChange: val => emit('update:modelValue', val as never),
  onExpandedChange: next => emit('update:expanded', next),
});

provideTreeContext(api as never);

defineExpose({
  element: api.element,
  value: api.value,
  selectedKeys: api.selectedKeys,
  expandedKeys: api.expandedKeys,
  flatItems: api.flatItems,
  select: api.select,
  toggleExpanded: api.toggleExpanded,
  setExpanded: api.setExpanded,
  focusKey: api.focusKey,
});

const { flatItems, selectedKeys, expandedKeys } = api;
const { root } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot
      :props="root"
      :flat-items="flatItems"
      :selected-keys="selectedKeys"
      :expanded-keys="expandedKeys"
    />
  </TemplateMerge>
  <ul v-else-if="!as || as === 'ul'" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :flat-items="flatItems"
      :selected-keys="selectedKeys"
      :expanded-keys="expandedKeys"
    />
  </ul>
  <Primitive v-else :as="as" v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :flat-items="flatItems"
      :selected-keys="selectedKeys"
      :expanded-keys="expandedKeys"
    />
  </Primitive>
</template>

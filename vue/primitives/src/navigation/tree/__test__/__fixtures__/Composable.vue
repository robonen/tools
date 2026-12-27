<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { TreeSelectionBehavior } from '../../composables/context';
import { shallowRef } from 'vue';
import { useTree } from '../../index';

interface DemoNode {
  id: string;
  label: string;
  disabled?: boolean;
  children?: DemoNode[];
}

const props = withDefaults(defineProps<{
  defaultValue?: string | string[];
  defaultExpanded?: string[];
  multiple?: boolean;
  selectionBehavior?: TreeSelectionBehavior;
  propagateSelect?: boolean;
  bubbleSelect?: boolean;
  loop?: boolean;
  disabled?: boolean;
  dir?: Direction;
}>(), {
  defaultExpanded: () => [],
  multiple: false,
  selectionBehavior: 'toggle',
  propagateSelect: false,
  bubbleSelect: false,
  loop: false,
  disabled: false,
  dir: 'ltr',
});

const treeData: DemoNode[] = [
  {
    id: 'src',
    label: 'Source',
    children: [
      { id: 'app', label: 'App.vue' },
      { id: 'old', label: 'Legacy.ts', disabled: true },
      {
        id: 'lib',
        label: 'Library',
        children: [
          { id: 'math', label: 'Math.ts' },
          { id: 'text', label: 'Text.ts' },
        ],
      },
    ],
  },
  {
    id: 'docs',
    label: 'Docs',
    children: [{ id: 'guide', label: 'Guide.md' }],
  },
  { id: 'readme', label: 'Readme.md' },
];

const chosen = shallowRef<string | string[] | undefined>(props.defaultValue);
const openKeys = shallowRef<string[]>([...props.defaultExpanded]);

const tree = useTree<DemoNode>({
  items: treeData,
  getKey: n => n.id,
  getChildren: n => n.children,
  getLabel: n => n.label,
  getDisabled: n => Boolean(n.disabled),
  modelValue: chosen,
  defaultValue: props.defaultValue,
  expanded: openKeys,
  defaultExpanded: props.defaultExpanded,
  multiple: () => props.multiple,
  selectionBehavior: () => props.selectionBehavior,
  propagateSelect: () => props.propagateSelect,
  bubbleSelect: () => props.bubbleSelect,
  loop: () => props.loop,
  disabled: () => props.disabled,
  dir: () => props.dir,
  onExpandedChange: (next) => {
    openKeys.value = next;
  },
});

const { flatItems, selectedKeys, expandedKeys, getItemProps, itemRef } = tree;
const { root } = tree.parts;
</script>

<template>
  <div class="tr-wrap">
    <ul v-bind="root" :ref="root.ref" aria-label="Workspace files" class="tr-root">
      <li
        v-for="entry in flatItems"
        :key="entry.key"
        v-bind="getItemProps(entry)"
        :ref="itemRef(entry.key)"
        class="tr-item"
      >
        {{ entry.value.label }}
      </li>
    </ul>

    <output data-selected-out>{{ selectedKeys.join(',') || 'none' }}</output>
    <output data-expanded-out>{{ expandedKeys.join(',') || 'none' }}</output>
  </div>
</template>

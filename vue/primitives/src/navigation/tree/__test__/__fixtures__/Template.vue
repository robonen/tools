<script setup lang="ts">
import type { Direction } from '../../../../utilities/config-provider';
import type { TreeSelectionBehavior } from '../../composables/context';
import { shallowRef } from 'vue';
import { TreeItem, TreeRoot } from '../../index';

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
</script>

<template>
  <div class="tr-wrap">
    <TreeRoot
      v-slot="{ props: rootProps, flatItems }"
      as="template"
      :model-value="chosen as never"
      :default-value="props.defaultValue"
      :expanded="openKeys"
      :default-expanded="props.defaultExpanded"
      :items="treeData"
      :get-key="(n) => n.id"
      :get-children="(n) => n.children"
      :get-label="(n) => n.label"
      :get-disabled="(n) => Boolean(n.disabled)"
      :multiple="props.multiple"
      :selection-behavior="props.selectionBehavior"
      :propagate-select="props.propagateSelect"
      :bubble-select="props.bubbleSelect"
      :loop="props.loop"
      :disabled="props.disabled"
      :dir="props.dir"
      @update:model-value="(val: string | string[] | undefined) => { chosen = val; }"
      @update:expanded="(next: string[]) => { openKeys = next; }"
    >
      <ul v-bind="rootProps" :ref="rootProps.ref" aria-label="Workspace files" class="tr-root custom-tree-root">
        <TreeItem
          v-for="entry in flatItems"
          :key="entry.key"
          v-slot="{ props: itemProps }"
          as="template"
          :item="entry"
        >
          <li v-bind="itemProps" :ref="itemProps.ref" class="tr-item custom-tree-item">
            {{ entry.value.label }}
          </li>
        </TreeItem>
      </ul>
    </TreeRoot>

    <output data-selected-out>{{ Array.isArray(chosen) ? (chosen.join(',') || 'none') : (chosen ?? 'none') }}</output>
    <output data-expanded-out>{{ openKeys.join(',') || 'none' }}</output>
  </div>
</template>

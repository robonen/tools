<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { TreeItem, TreeRoot } from '../../index';

interface BenchNode {
  key: string;
  label: string;
  children?: BenchNode[];
}

const props = withDefaults(defineProps<{ n?: number }>(), { n: 1 });
const selected = shallowRef<string | undefined>('n-1');

const treeNodes = computed<BenchNode[]>(() => {
  const out: BenchNode[] = [];
  for (let i = 1; i <= props.n; i++)
    out.push({ key: `n-${i}`, label: `Node ${i}` });
  return out;
});
</script>

<template>
  <div>
    <button type="button" data-flip @click="selected = selected === 'n-1' ? `n-${props.n}` : 'n-1'">
      Flip
    </button>
    <TreeRoot
      v-slot="{ flatItems }"
      :model-value="selected"
      :items="treeNodes"
      :get-key="(item) => item.key"
      :get-label="(item) => item.label"
      aria-label="Bench tree"
    >
      <TreeItem
        v-for="item in flatItems"
        :key="item.key"
        :item="item"
      >
        {{ item.value.label }}
      </TreeItem>
    </TreeRoot>
  </div>
</template>

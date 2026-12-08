<script setup lang="ts">
import { ref } from 'vue';
import ListboxContent from '../../components/ListboxContent.vue';
import ListboxItem from '../../components/ListboxItem.vue';
import ListboxRoot from '../../components/ListboxRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const items = Array.from({ length: n }, (_, i) => `Item ${i}`);
const value = ref<string>();
</script>

<template>
  <button data-flip type="button" @click="value = value === items[0] ? items.at(-1) : items[0]">
    Flip
  </button>
  <ListboxRoot v-model="value">
    <ListboxContent aria-label="Items">
      <ListboxItem v-for="item in items" :key="item" :value="item">
        {{ item }}
      </ListboxItem>
    </ListboxContent>
  </ListboxRoot>
</template>

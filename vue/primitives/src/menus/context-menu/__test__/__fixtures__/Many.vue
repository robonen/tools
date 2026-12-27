<script setup lang="ts">
import { ref } from 'vue';
import ContextMenuContent from '../../components/ContextMenuContent.vue';
import ContextMenuRoot from '../../components/ContextMenuRoot.vue';
import ContextMenuTrigger from '../../components/ContextMenuTrigger.vue';
import { ContextMenuItem, ContextMenuPortal } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <ContextMenuRoot v-for="i in n" :key="i">
    <ContextMenuTrigger>
      {{ flipped ? 'Cell' : 'Row' }} {{ i }}
    </ContextMenuTrigger>
    <ContextMenuPortal>
      <ContextMenuContent>
        <ContextMenuItem>Cut {{ i }}</ContextMenuItem>
        <ContextMenuItem>Delete {{ i }}</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenuPortal>
  </ContextMenuRoot>
</template>

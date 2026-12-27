<script setup lang="ts">
import { ref } from 'vue';
import DropdownMenuContent from '../../components/DropdownMenuContent.vue';
import DropdownMenuRoot from '../../components/DropdownMenuRoot.vue';
import DropdownMenuTrigger from '../../components/DropdownMenuTrigger.vue';
import { DropdownMenuItem, DropdownMenuPortal } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <DropdownMenuRoot v-for="i in n" :key="i">
    <DropdownMenuTrigger>
      {{ flipped ? 'Row' : 'Options' }} {{ i }}
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent>
        <DropdownMenuItem>Edit {{ i }}</DropdownMenuItem>
        <DropdownMenuItem>Delete {{ i }}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>

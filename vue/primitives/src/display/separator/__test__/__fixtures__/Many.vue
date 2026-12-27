<script setup lang="ts">
import { shallowRef } from 'vue';
import Separator from '../../components/Separator.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const vertical = shallowRef(false);
</script>

<template>
  <button data-flip type="button" @click="vertical = !vertical">
    Flip
  </button>
  <Separator
    v-for="i in n"
    :key="i"
    :orientation="vertical ? 'vertical' : 'horizontal'"
  />
</template>

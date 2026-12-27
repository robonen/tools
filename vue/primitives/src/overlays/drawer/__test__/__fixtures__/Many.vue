<script setup lang="ts">
import { ref } from 'vue';
import DrawerContent from '../../components/DrawerContent.vue';
import DrawerRoot from '../../components/DrawerRoot.vue';
import { DrawerTitle, DrawerTrigger } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <DrawerRoot v-for="i in n" :key="i">
    <DrawerTrigger>{{ flipped ? 'Edit' : 'Open' }} {{ i }}</DrawerTrigger>
    <DrawerContent>
      <DrawerTitle>Drawer {{ i }}</DrawerTitle>
    </DrawerContent>
  </DrawerRoot>
</template>

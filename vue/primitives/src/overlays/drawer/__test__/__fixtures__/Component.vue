<script setup lang="ts">
import { ref } from 'vue';
import DrawerContent from '../../components/DrawerContent.vue';
import DrawerHandle from '../../components/DrawerHandle.vue';
import DrawerOverlay from '../../components/DrawerOverlay.vue';
import DrawerRoot from '../../components/DrawerRoot.vue';
import { DrawerClose, DrawerDescription, DrawerPortal, DrawerTitle, DrawerTrigger } from '../../index';

const { defaultOpen = false, modal = true, dismissible = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean; dismissible?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <DrawerRoot v-model:open="open" :modal="modal" :dismissible="dismissible">
    <DrawerTrigger>Filters</DrawerTrigger>
    <DrawerPortal>
      <DrawerOverlay class="overlay" />
      <DrawerContent class="content" style="position: fixed; bottom: 0; height: 200px; width: 200px">
        <DrawerHandle />
        <DrawerTitle>Filters</DrawerTitle>
        <DrawerDescription>Narrow the results.</DrawerDescription>
        <DrawerClose>Done</DrawerClose>
      </DrawerContent>
    </DrawerPortal>
  </DrawerRoot>
  <output data-open>{{ open }}</output>
</template>

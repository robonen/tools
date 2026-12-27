<script setup lang="ts">
import { ref } from 'vue';
import MenubarContent from '../../components/MenubarContent.vue';
import MenubarMenu from '../../components/MenubarMenu.vue';
import MenubarRoot from '../../components/MenubarRoot.vue';
import MenubarTrigger from '../../components/MenubarTrigger.vue';
import { MenubarItem, MenubarPortal } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <MenubarRoot aria-label="Menu bar">
    <MenubarMenu v-for="i in n" :key="i" :value="`m-${i}`">
      <MenubarTrigger>
        {{ flipped ? 'Tab' : 'Menu' }} {{ i }}
      </MenubarTrigger>
      <MenubarPortal>
        <MenubarContent>
          <MenubarItem>Open {{ i }}</MenubarItem>
          <MenubarItem>Save {{ i }}</MenubarItem>
        </MenubarContent>
      </MenubarPortal>
    </MenubarMenu>
  </MenubarRoot>
</template>

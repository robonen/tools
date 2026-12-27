<script setup lang="ts">
import { ref } from 'vue';
import MenuContent from '../../components/MenuContent.vue';
import MenuItem from '../../components/MenuItem.vue';
import MenuPortal from '../../components/MenuPortal.vue';
import MenuRoot from '../../components/MenuRoot.vue';
import { MenuAnchor } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <MenuRoot v-for="i in n" :key="i">
    <MenuAnchor as="button" type="button">
      {{ flipped ? 'Row' : 'Actions' }} {{ i }}
    </MenuAnchor>
    <MenuPortal>
      <MenuContent>
        <MenuItem>Edit {{ i }}</MenuItem>
        <MenuItem>Delete {{ i }}</MenuItem>
      </MenuContent>
    </MenuPortal>
  </MenuRoot>
</template>

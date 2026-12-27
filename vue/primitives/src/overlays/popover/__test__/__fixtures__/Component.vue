<script setup lang="ts">
import { ref } from 'vue';
import PopoverAnchor from '../../components/PopoverAnchor.vue';
import PopoverClose from '../../components/PopoverClose.vue';
import PopoverContent from '../../components/PopoverContent.vue';
import PopoverPortal from '../../components/PopoverPortal.vue';
import PopoverRoot from '../../components/PopoverRoot.vue';
import PopoverTrigger from '../../components/PopoverTrigger.vue';
import { PopoverArrow } from '../../index';

const { defaultOpen = false, modal = false, anchored = false } = defineProps<{ defaultOpen?: boolean; modal?: boolean; anchored?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <PopoverRoot v-model:open="open" :default-open="defaultOpen" :modal="modal">
    <PopoverTrigger>Settings</PopoverTrigger>
    <button type="button" class="outside">
      Outside
    </button>
    <PopoverAnchor v-if="anchored" class="anchor" style="margin-top: 80px; height: 20px">
      Anchor
    </PopoverAnchor>
    <PopoverPortal>
      <PopoverContent class="content">
        <input aria-label="Name">
        <PopoverClose>Done</PopoverClose>
        <PopoverArrow />
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
  <output data-open>{{ open }}</output>
</template>

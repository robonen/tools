<script setup lang="ts">
import { shallowRef } from 'vue';
import PopperAnchor from '../../components/PopperAnchor.vue';
import PopperContent from '../../components/PopperContent.vue';
import PopperRoot from '../../components/PopperRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const top = shallowRef(false);
</script>

<template>
  <button data-flip type="button" @click="top = !top">
    Flip
  </button>
  <PopperRoot v-for="i in n" :key="i">
    <PopperAnchor as="span">
      {{ i }}
    </PopperAnchor>
    <PopperContent :side="top ? 'top' : 'bottom'">
      Floating {{ i }}
    </PopperContent>
  </PopperRoot>
</template>

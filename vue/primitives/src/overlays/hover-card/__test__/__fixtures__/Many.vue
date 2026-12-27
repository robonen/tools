<script setup lang="ts">
import { ref } from 'vue';
import HoverCardContent from '../../components/HoverCardContent.vue';
import HoverCardPortal from '../../components/HoverCardPortal.vue';
import HoverCardRoot from '../../components/HoverCardRoot.vue';
import HoverCardTrigger from '../../components/HoverCardTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <HoverCardRoot v-for="i in n" :key="i">
    <HoverCardTrigger :href="`#user-${i}`">
      {{ flipped ? '@ada' : '@grace' }} {{ i }}
    </HoverCardTrigger>
    <HoverCardPortal>
      <HoverCardContent>Profile {{ i }}</HoverCardContent>
    </HoverCardPortal>
  </HoverCardRoot>
</template>

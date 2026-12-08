<script setup lang="ts">
import { ref } from 'vue';
import DialogContent from '../../components/DialogContent.vue';
import DialogRoot from '../../components/DialogRoot.vue';
import DialogTitle from '../../components/DialogTitle.vue';
import DialogTrigger from '../../components/DialogTrigger.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <DialogRoot v-for="i in n" :key="i" :modal="false">
    <DialogTrigger>{{ flipped ? 'Open' : 'Show' }} {{ i }}</DialogTrigger>
    <DialogContent>
      <DialogTitle>Dialog {{ i }}</DialogTitle>
    </DialogContent>
  </DialogRoot>
</template>

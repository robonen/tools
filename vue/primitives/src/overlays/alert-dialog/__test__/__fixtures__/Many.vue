<script setup lang="ts">
import { ref } from 'vue';
import AlertDialogCancel from '../../components/AlertDialogCancel.vue';
import AlertDialogContent from '../../components/AlertDialogContent.vue';
import AlertDialogRoot from '../../components/AlertDialogRoot.vue';
import { AlertDialogTitle, AlertDialogTrigger } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <AlertDialogRoot v-for="i in n" :key="i">
    <AlertDialogTrigger>{{ flipped ? 'Remove' : 'Delete' }} {{ i }}</AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogTitle>Delete {{ i }}?</AlertDialogTitle>
      <AlertDialogCancel>Cancel</AlertDialogCancel>
    </AlertDialogContent>
  </AlertDialogRoot>
</template>

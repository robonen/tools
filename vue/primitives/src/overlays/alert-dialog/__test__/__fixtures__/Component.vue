<script setup lang="ts">
import { ref } from 'vue';
import AlertDialogAction from '../../components/AlertDialogAction.vue';
import AlertDialogCancel from '../../components/AlertDialogCancel.vue';
import AlertDialogContent from '../../components/AlertDialogContent.vue';
import AlertDialogRoot from '../../components/AlertDialogRoot.vue';
import { AlertDialogDescription, AlertDialogOverlay, AlertDialogPortal, AlertDialogTitle, AlertDialogTrigger } from '../../index';

const { defaultOpen = false } = defineProps<{ defaultOpen?: boolean }>();
const open = ref(defaultOpen);
const deleted = ref(false);
</script>

<template>
  <AlertDialogRoot v-model:open="open" :default-open="defaultOpen">
    <AlertDialogTrigger>Delete project</AlertDialogTrigger>
    <button type="button" class="outside">
      Outside
    </button>
    <AlertDialogPortal>
      <AlertDialogOverlay class="overlay" />
      <AlertDialogContent class="content">
        <AlertDialogTitle>Delete project</AlertDialogTitle>
        <AlertDialogDescription>It cannot be undone.</AlertDialogDescription>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction @click="deleted = true">
          Delete
        </AlertDialogAction>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
  <output data-open>{{ open }}</output>
  <output data-deleted>{{ deleted }}</output>
</template>

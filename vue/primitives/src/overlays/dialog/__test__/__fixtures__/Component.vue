<script setup lang="ts">
import { ref } from 'vue';
import DialogClose from '../../components/DialogClose.vue';
import DialogContent from '../../components/DialogContent.vue';
import DialogDescription from '../../components/DialogDescription.vue';
import DialogOverlay from '../../components/DialogOverlay.vue';
import DialogPortal from '../../components/DialogPortal.vue';
import DialogRoot from '../../components/DialogRoot.vue';
import DialogTitle from '../../components/DialogTitle.vue';
import DialogTrigger from '../../components/DialogTrigger.vue';

const { defaultOpen = false, modal = true } = defineProps<{ defaultOpen?: boolean; modal?: boolean }>();
const open = ref(defaultOpen);
</script>

<template>
  <DialogRoot v-model:open="open" :default-open="defaultOpen" :modal="modal">
    <DialogTrigger>Edit profile</DialogTrigger>
    <button type="button" class="outside">
      Outside
    </button>
    <DialogPortal>
      <DialogOverlay class="overlay" />
      <DialogContent class="content">
        <DialogTitle>Edit profile</DialogTitle>
        <DialogDescription>Change your public name.</DialogDescription>
        <input aria-label="Name">
        <DialogClose>Done</DialogClose>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
  <output>{{ open }}</output>
</template>

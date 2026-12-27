<script setup lang="ts">
import { shallowRef } from 'vue';
import ToastClose from '../../components/ToastClose.vue';
import ToastDescription from '../../components/ToastDescription.vue';
import ToastProvider from '../../components/ToastProvider.vue';
import ToastRoot from '../../components/ToastRoot.vue';
import ToastTitle from '../../components/ToastTitle.vue';
import ToastViewport from '../../components/ToastViewport.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = shallowRef(false);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="flipped = !flipped"
    >
      Flip
    </button>
    <ToastProvider :duration="Infinity">
      <ToastViewport>
        <ToastRoot
          v-for="i in n"
          :key="i"
          :type="flipped ? 'foreground' : 'background'"
        >
          <ToastTitle>Toast {{ i }}</ToastTitle>
          <ToastDescription>{{ flipped ? 'Updated' : 'Ready' }}</ToastDescription>
          <ToastClose aria-label="Dismiss">
            ×
          </ToastClose>
        </ToastRoot>
      </ToastViewport>
    </ToastProvider>
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from '../../index';

withDefaults(defineProps<{ n?: number }>(), { n: 1 });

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
    <ScrollAreaRoot
      v-for="i in n"
      :key="i"
      type="hover"
      :dir="flipped ? 'rtl' : 'ltr'"
      style="width: 100px; height: 80px;"
    >
      <ScrollAreaViewport style="width: 100%; height: 100%;">
        <div style="height: 200px;">
          Row {{ i }} ({{ flipped ? 'B' : 'A' }})
        </div>
      </ScrollAreaViewport>
      <ScrollAreaScrollbar
        orientation="vertical"
        style="width: 8px;"
      >
        <ScrollAreaThumb />
      </ScrollAreaScrollbar>
    </ScrollAreaRoot>
  </div>
</template>

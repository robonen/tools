<script setup lang="ts">
import { shallowRef } from 'vue';
import QrCodeCells from '../../components/QrCodeCells.vue';
import QrCodeMarkers from '../../components/QrCodeMarkers.vue';
import QrCodeRoot from '../../components/QrCodeRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const alt = shallowRef(false);
</script>

<template>
  <button data-flip type="button" @click="alt = !alt">
    Flip
  </button>
  <QrCodeRoot
    v-for="i in n"
    :key="i"
    :value="alt ? `https://example.com/b/${i}` : `https://example.com/a/${i}`"
    label="Code"
  >
    <QrCodeCells />
    <QrCodeMarkers />
  </QrCodeRoot>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue';
import AngleDialRoot from '../../components/AngleDialRoot.vue';
import AngleDialThumb from '../../components/AngleDialThumb.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const angle = shallowRef(45);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="angle = angle === 45 ? 210 : 45"
    >
      Flip
    </button>
    <AngleDialRoot
      v-for="i in n"
      :key="i"
      :value="angle"
    >
      <AngleDialThumb aria-label="Angle" />
    </AngleDialRoot>
  </div>
</template>

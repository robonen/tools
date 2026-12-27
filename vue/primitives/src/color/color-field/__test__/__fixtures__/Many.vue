<script setup lang="ts">
import { shallowRef } from 'vue';
import ColorFieldInput from '../../components/ColorFieldInput.vue';
import ColorFieldLabel from '../../components/ColorFieldLabel.vue';
import ColorFieldRoot from '../../components/ColorFieldRoot.vue';
import ColorFieldSwatch from '../../components/ColorFieldSwatch.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const current = shallowRef('#7c5cff');
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="current = current === '#7c5cff' ? '#00c48c' : '#7c5cff'"
    >
      Flip
    </button>
    <ColorFieldRoot
      v-for="i in n"
      :key="i"
      :model-value="current"
    >
      <ColorFieldLabel>Color {{ i }}</ColorFieldLabel>
      <ColorFieldSwatch />
      <ColorFieldInput />
    </ColorFieldRoot>
  </div>
</template>

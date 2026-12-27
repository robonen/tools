<script setup lang="ts">
import { ref } from 'vue';
import PinInputInput from '../../components/PinInputInput.vue';
import PinInputRoot from '../../components/PinInputRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const digit = ref(0);
const value = ref<string[]>(['1', '2', '3', '0']);
</script>

<template>
  <button data-flip type="button" @click="digit = (digit + 1) % 10; value = ['1', '2', '3', String(digit)]">
    Next
  </button>
  <PinInputRoot v-for="i in n" :key="i" :model-value="value" :aria-label="`Code ${i}`">
    <PinInputInput v-for="c in 4" :key="c" :index="c - 1" />
  </PinInputRoot>
</template>

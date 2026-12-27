<script setup lang="ts">
import { ref } from 'vue';
import ToolbarButton from '../../components/ToolbarButton.vue';
import ToolbarRoot from '../../components/ToolbarRoot.vue';
import ToolbarSeparator from '../../components/ToolbarSeparator.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <ToolbarRoot aria-label="Actions">
    <template v-for="i in n" :key="i">
      <ToolbarButton>
        {{ flipped ? 'Action' : 'Tool' }} {{ i }}
      </ToolbarButton>
      <ToolbarSeparator v-if="i % 5 === 0" />
    </template>
  </ToolbarRoot>
</template>

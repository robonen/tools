<script setup lang="ts">
import { ref } from 'vue';
import EditableArea from '../../components/EditableArea.vue';
import EditableInput from '../../components/EditableInput.vue';
import EditablePreview from '../../components/EditablePreview.vue';
import EditableRoot from '../../components/EditableRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const count = ref(0);
</script>

<template>
  <button data-flip type="button" @click="count++">
    Next
  </button>
  <EditableRoot v-for="i in n" :key="i" :model-value="`Item ${i} v${count}`">
    <EditableArea>
      <EditablePreview />
      <EditableInput :aria-label="`Item ${i}`" />
    </EditableArea>
  </EditableRoot>
</template>

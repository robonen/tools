<script setup lang="ts">
import { ref } from 'vue';
import SelectContent from '../../components/SelectContent.vue';
import SelectIcon from '../../components/SelectIcon.vue';
import SelectItem from '../../components/SelectItem.vue';
import SelectItemText from '../../components/SelectItemText.vue';
import SelectPortal from '../../components/SelectPortal.vue';
import SelectRoot from '../../components/SelectRoot.vue';
import SelectTrigger from '../../components/SelectTrigger.vue';
import SelectValue from '../../components/SelectValue.vue';
import SelectViewport from '../../components/SelectViewport.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);

const items = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma' },
];
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <SelectRoot
    v-for="i in n"
    :key="i"
    :items="items"
    :model-value="flipped ? 'b' : 'a'"
  >
    <SelectTrigger :aria-label="`Select ${i}`">
      <SelectValue placeholder="Choose…" />
      <SelectIcon />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent position="popper">
        <SelectViewport>
          <SelectItem v-for="opt in items" :key="opt.value" :value="opt.value">
            <SelectItemText>{{ opt.label }}</SelectItemText>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import CommandInput from '../../components/CommandInput.vue';
import CommandItem from '../../components/CommandItem.vue';
import CommandList from '../../components/CommandList.vue';
import CommandRoot from '../../components/CommandRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const flipped = ref(false);
</script>

<template>
  <button data-flip type="button" @click="flipped = !flipped">
    Flip
  </button>
  <CommandRoot label="Bench palette">
    <CommandInput placeholder="Search…" />
    <CommandList>
      <CommandItem
        v-for="i in n"
        :key="i"
        :value="`cmd-${i}`"
        :text-value="`${flipped ? 'Action' : 'Command'} ${i}`"
      >
        {{ flipped ? 'Action' : 'Command' }} {{ i }}
      </CommandItem>
    </CommandList>
  </CommandRoot>
</template>

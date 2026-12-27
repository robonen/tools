<script setup lang="ts">
import { ref } from 'vue';
import TagsInputInput from '../../components/TagsInputInput.vue';
import TagsInputItem from '../../components/TagsInputItem.vue';
import TagsInputItemDelete from '../../components/TagsInputItemDelete.vue';
import TagsInputItemText from '../../components/TagsInputItemText.vue';
import TagsInputRoot from '../../components/TagsInputRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const count = ref(0);
const tags = ref(['a', 'b', 'c0']);
</script>

<template>
  <button data-flip type="button" @click="count++; tags = ['a', 'b', `c${count}`]">
    Next
  </button>
  <TagsInputRoot v-for="i in n" :key="i" :model-value="tags">
    <TagsInputItem v-for="(tag, t) in tags" :key="t" :value="tag" :index="t">
      <TagsInputItemText />
      <TagsInputItemDelete>×</TagsInputItemDelete>
    </TagsInputItem>
    <TagsInputInput :aria-label="`Tags ${i}`" />
  </TagsInputRoot>
</template>

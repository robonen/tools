<script setup lang="ts">
import type { TagsInputMembership } from '../../../composables/useTagsInputItem';
import { useTagsInputItem } from '../../../composables/useTagsInputItem';

const props = defineProps<{ tags: TagsInputMembership<string>; value: string; index: number }>();

const { parts: { item, text: textPart, delete: remove }, text } = useTagsInputItem<string>({ tags: props.tags, value: () => props.value, index: () => props.index });
</script>

<template>
  <div v-bind="item">
    <span v-bind="textPart">{{ text }}</span>
    <button v-bind="remove">
      ×
    </button>
  </div>
</template>

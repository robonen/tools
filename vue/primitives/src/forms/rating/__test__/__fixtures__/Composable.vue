<script setup lang="ts">
import { ref } from 'vue';
import { useRating, useRatingItem } from '../../index';

const props = withDefaults(defineProps<{
  defaultValue?: number;
  max?: number;
  allowHalf?: boolean;
  disabled?: boolean;
  name?: string;
}>(), {
  defaultValue: 3,
  max: 5,
  allowHalf: false,
  disabled: false,
  name: undefined,
});

const value = ref(props.defaultValue);

const rating = useRating({
  modelValue: value,
  defaultValue: props.defaultValue,
  max: () => props.max,
  allowHalf: () => props.allowHalf,
  disabled: () => props.disabled,
  name: () => props.name,
  onChange: (next) => {
    value.value = next;
  },
});

const itemApis = Array.from({ length: props.max }, (_, idx) =>
  useRatingItem({ rating, index: idx + 1 }));

const { root, input } = rating.parts;
const { hasInput } = rating;
</script>

<template>
  <form>
    <div v-bind="root" :ref="root.ref" aria-label="Product rating">
      <span
        v-for="entry in itemApis"
        :key="entry.index.value"
        v-bind="entry.parts.item.value"
        :ref="entry.parts.item.value.ref"
      >
        {{ entry.state.value === 'full' ? '★' : entry.state.value === 'half' ? '⯨' : '☆' }}
      </span>
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </div>
    <output>{{ value }}</output>
  </form>
</template>

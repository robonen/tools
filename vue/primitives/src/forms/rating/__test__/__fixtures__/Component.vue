<script setup lang="ts">
import { ref } from 'vue';
import { RatingItem, RatingRoot } from '../../index';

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
</script>

<template>
  <form>
    <RatingRoot
      v-model="value"
      aria-label="Product rating"
      :default-value="props.defaultValue"
      :max="props.max"
      :allow-half="props.allowHalf"
      :disabled="props.disabled"
      :name="props.name"
      v-slot="{ items }"
    >
      <RatingItem v-for="i in items" :key="i" :index="i" v-slot="{ state }">
        {{ state === 'full' ? '★' : state === 'half' ? '⯨' : '☆' }}
      </RatingItem>
    </RatingRoot>
    <output>{{ value }}</output>
  </form>
</template>

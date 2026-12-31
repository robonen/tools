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
      as="template"
      :default-value="props.defaultValue"
      :max="props.max"
      :allow-half="props.allowHalf"
      :disabled="props.disabled"
      :name="props.name"
      v-slot="{ props: rootProps, items }"
    >
      <div v-bind="rootProps" :ref="rootProps.ref" aria-label="Product rating">
        <RatingItem
          v-for="i in items"
          :key="i"
          as="template"
          :index="i"
          v-slot="{ props: itemProps, state }"
        >
          <span v-bind="itemProps" :ref="itemProps.ref">
            {{ state === 'full' ? '★' : state === 'half' ? '⯨' : '☆' }}
          </span>
        </RatingItem>
      </div>
    </RatingRoot>
    <output>{{ value }}</output>
  </form>
</template>

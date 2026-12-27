<script setup lang="ts">
import { shallowRef } from 'vue';
import {
  DatePickerContent,
  DatePickerField,
  DatePickerRoot,
  DatePickerTrigger,
} from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();

const dayA = new Date(2026, 5, 10);
const dayB = new Date(2026, 5, 22);
const anchor = new Date(2026, 5, 1);
const selected = shallowRef<Date>(dayA);
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="selected = selected === dayA ? dayB : dayA"
    >
      Flip
    </button>
    <DatePickerRoot
      v-for="i in n"
      :key="i"
      :model-value="selected"
      :default-placeholder="anchor"
    >
      <DatePickerField aria-label="Date" />
      <DatePickerTrigger>Pick</DatePickerTrigger>
      <DatePickerContent>
        <div>Calendar</div>
      </DatePickerContent>
    </DatePickerRoot>
  </div>
</template>

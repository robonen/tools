<script setup lang="ts">
import { CheckboxGroupRoot, CheckboxIndicator, CheckboxRoot } from '@robonen/primitives';
import { ref } from 'vue';

const ingredients = [
  { value: 'cheese', label: 'Extra cheese' },
  { value: 'mushrooms', label: 'Mushrooms' },
  { value: 'olives', label: 'Olives' },
];
const allValues = ingredients.map(item => item.value);

const toppings = ref<string[]>(['cheese']);
const acceptedTerms = ref<boolean | 'indeterminate'>(false);

const box = 'grid place-items-center w-5 h-5 rounded-md border border-border bg-bg-inset outline-none transition-colors data-[state=checked]:bg-accent data-[state=indeterminate]:bg-accent data-[state=checked]:border-accent data-[state=indeterminate]:border-accent data-[disabled]:opacity-50 focus-visible:ring-2 focus-visible:ring-ring';
</script>

<template>
  <div class="flex flex-col gap-6 p-6 max-w-sm bg-bg text-fg border border-border rounded-xl">
    <CheckboxGroupRoot v-model="toppings" :all-values="allValues" name="toppings" aria-labelledby="toppings-label" class="flex flex-col gap-3">
      <span id="toppings-label" class="text-sm font-semibold text-fg">Toppings</span>

      <label class="flex items-center gap-3 cursor-pointer select-none">
        <CheckboxRoot parent :class="box">
          <CheckboxIndicator v-slot="{ state }" class="text-accent-fg">
            <svg v-if="state === 'indeterminate'" width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6h7" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
            </svg>
            <svg v-else width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M2.5 6.5 5 9l4.5-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </CheckboxIndicator>
        </CheckboxRoot>
        <span class="text-sm font-medium">Select all</span>
        <span class="ml-auto text-xs text-fg-subtle">{{ toppings.length }}/{{ ingredients.length }}</span>
      </label>

      <div class="flex flex-col gap-2 pl-2 border-l border-border">
        <label v-for="item in ingredients" :key="item.value" class="flex items-center gap-3 cursor-pointer select-none">
          <CheckboxRoot :value="item.value" :class="box">
            <CheckboxIndicator class="text-accent-fg">
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2.5 6.5 5 9l4.5-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </CheckboxIndicator>
          </CheckboxRoot>
          <span class="text-sm text-fg">{{ item.label }}</span>
        </label>
      </div>
    </CheckboxGroupRoot>

    <label class="flex items-start gap-3 cursor-pointer select-none">
      <CheckboxRoot
        v-model="acceptedTerms"
        required
        class="grid place-items-center w-5 h-5 mt-0.5 rounded-md border border-border bg-bg-inset outline-none transition-colors data-[state=checked]:bg-emerald-500 data-[state=checked]:border-emerald-500 dark:data-[state=checked]:bg-emerald-400 dark:data-[state=checked]:border-emerald-400 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CheckboxIndicator class="text-white dark:text-bg">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <path d="M2.5 6.5 5 9l4.5-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </CheckboxIndicator>
      </CheckboxRoot>
      <span class="text-sm text-fg-muted">I accept the terms and conditions</span>
    </label>

    <p
      class="text-xs"
      :class="acceptedTerms === true ? 'text-emerald-600 dark:text-emerald-400' : 'text-fg-subtle'"
    >
      {{ acceptedTerms === true ? 'Ready to submit' : 'Please accept the terms to continue' }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import CheckboxGroupRoot from '../../components/CheckboxGroupRoot.vue';
import CheckboxIndicator from '../../components/CheckboxIndicator.vue';
import CheckboxRoot from '../../components/CheckboxRoot.vue';

const { defaultValue = ['cheese'], disabled = false, required = false, name, lockOlives = false, roving = false } = defineProps<{ defaultValue?: string[]; disabled?: boolean; required?: boolean; name?: string; lockOlives?: boolean; roving?: boolean }>();
const all = ['cheese', 'mushrooms', 'olives'];
const toppings = ref([...defaultValue]);
</script>

<template>
  <form aria-label="Order">
    <CheckboxGroupRoot v-model="toppings" :default-value="defaultValue" :all-values="all" :disabled="disabled" :required="required" :name="name" :roving-focus="roving" aria-label="Toppings">
      <CheckboxRoot parent aria-label="All toppings">
        <CheckboxIndicator v-slot="{ state }">
          {{ state === 'indeterminate' ? '–' : '✓' }}
        </CheckboxIndicator>
      </CheckboxRoot>
      <CheckboxRoot v-for="item in all" :key="item" :value="item" :aria-label="item" :disabled="lockOlives && item === 'olives'">
        <CheckboxIndicator>✓</CheckboxIndicator>
      </CheckboxRoot>
    </CheckboxGroupRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ toppings.join(',') }}</output>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Radio from '../../components/Radio.vue';
import RadioGroupIndicator from '../../components/RadioGroupIndicator.vue';

const { defaultChecked = false, disabled = false, required = false, name } = defineProps<{ defaultChecked?: boolean; disabled?: boolean; required?: boolean; name?: string }>();
const on = ref(defaultChecked);
</script>

<template>
  <form aria-label="Terms">
    <Radio v-model="on" :default-value="defaultChecked" :disabled="disabled" :required="required" :name="name" value="yes" aria-label="Accept">
      <RadioGroupIndicator class="dot" />
    </Radio>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ on }}</output>
</template>
